const Vehicle = require('../models/Vehicle');
const Business = require('../models/Business');
const Booking = require('../models/Booking');
const { paginate, escapeRegex, pick, sameId } = require('../utils/helpers');

// Fields an owner is allowed to set. Owner, status, rating etc. are controlled by the server.
const EDITABLE_FIELDS = [
  'title', 'brand', 'model', 'year', 'transmission', 'fuelType', 'seats', 'doors',
  'location', 'coordinates', 'description', 'images', 'dailyPrice', 'weeklyDiscount',
  'monthlyDiscount', 'category', 'features', 'mileage', 'fuelPolicy', 'insurance', 'availability',
];

const MAX_IMAGES = 8;

const sanitizeVehicleInput = (body) => {
  const data = pick(body, EDITABLE_FIELDS);
  ['year', 'seats', 'doors', 'dailyPrice', 'weeklyDiscount', 'monthlyDiscount', 'mileage'].forEach((k) => {
    if (data[k] !== undefined && data[k] !== '') data[k] = Number(data[k]);
  });
  ['weeklyDiscount', 'monthlyDiscount'].forEach((k) => {
    if (data[k] !== undefined) data[k] = Math.min(90, Math.max(0, data[k] || 0));
  });
  if (Array.isArray(data.images)) data.images = data.images.filter(Boolean).slice(0, MAX_IMAGES);
  if (Array.isArray(data.features)) data.features = data.features.map(String).slice(0, 30);
  if (data.coordinates) {
    const lat = Number(data.coordinates.lat);
    const lng = Number(data.coordinates.lng);
    data.coordinates = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : undefined;
  }
  return data;
};

const validateVehicle = (data, { partial = false } = {}) => {
  const year = new Date().getFullYear();
  if (!partial || data.dailyPrice !== undefined) {
    if (!(data.dailyPrice > 0)) return 'Çmimi ditor duhet të jetë më i madh se 0';
  }
  if (data.year !== undefined && (data.year < 1980 || data.year > year + 1)) return 'Viti i prodhimit nuk është i vlefshëm';
  if (data.seats !== undefined && (data.seats < 1 || data.seats > 60)) return 'Numri i ulëseve nuk është i vlefshëm';
  if (data.doors !== undefined && (data.doors < 1 || data.doors > 10)) return 'Numri i dyerve nuk është i vlefshëm';
  return null;
};

const SORTS = {
  price_asc: { dailyPrice: 1 },
  price_desc: { dailyPrice: -1 },
  rating: { rating: -1, numReviews: -1 },
  year: { year: -1 },
  newest: { createdAt: -1 },
};

exports.getVehicles = async (req, res, next) => {
  try {
    const {
      brand, model, minPrice, maxPrice, transmission, fuelType,
      seats, category, location, search, sort, page, limit, owner, business,
      startDate, endDate,
    } = req.query;

    const filter = { status: 'approved', availability: true };

    if (brand) filter.brand = { $regex: escapeRegex(brand), $options: 'i' };
    if (model) filter.model = { $regex: escapeRegex(model), $options: 'i' };
    if (transmission) filter.transmission = transmission;
    if (fuelType) filter.fuelType = fuelType;
    if (seats) filter.seats = { $gte: parseInt(seats, 10) || 1 };
    if (category) filter.category = category;
    if (location) filter.location = { $regex: escapeRegex(location), $options: 'i' };
    if (owner) filter.owner = owner;
    if (business) filter.business = business;

    if (minPrice || maxPrice) {
      filter.dailyPrice = {};
      if (minPrice) filter.dailyPrice.$gte = parseFloat(minPrice) || 0;
      if (maxPrice) filter.dailyPrice.$lte = parseFloat(maxPrice) || Number.MAX_SAFE_INTEGER;
    }

    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ title: rx }, { brand: rx }, { model: rx }, { location: rx }, { description: rx }];
    }

    // Only show cars that are free for the requested dates.
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end > start) {
        const busy = await Booking.distinct('vehicle', {
          status: { $in: ['confirmed', 'active'] },
          startDate: { $lt: end },
          endDate: { $gt: start },
        });
        if (busy.length) filter._id = { $nin: busy };
      }
    }

    const sortOption = SORTS[sort] || SORTS.newest;
    const { page: pageNum, limit: limitNum, skip } = paginate(page, limit || 24);

    const [vehicles, total] = await Promise.all([
      // Only the cover photo is needed for result cards; full galleries are loaded on the detail page.
      Vehicle.find(filter, { images: { $slice: 1 } })
        .populate('owner', 'firstName lastName profilePhoto')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Vehicle.countDocuments(filter),
    ]);

    res.json({ success: true, count: vehicles.length, total, page: pageNum, pages: Math.ceil(total / limitNum), vehicles });
  } catch (error) {
    next(error);
  }
};

exports.getNearbyVehicles = async (req, res, next) => {
  try {
    const { lat, lng, maxDistance } = req.query;
    if (!lat || !lng) return res.status(400).json({ message: 'Latitude and longitude are required' });

    const distance = parseInt(maxDistance, 10) || 10000;
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    const degToKm = 111.32;
    const latDelta = distance / 1000 / degToKm;
    const lngDelta = distance / 1000 / (degToKm * Math.cos(latNum * (Math.PI / 180)));

    const vehicles = await Vehicle.find({
      status: 'approved',
      availability: true,
      'coordinates.lat': { $gte: latNum - latDelta, $lte: latNum + latDelta },
      'coordinates.lng': { $gte: lngNum - lngDelta, $lte: lngNum + lngDelta },
    }).populate('owner', 'firstName lastName profilePhoto');

    res.json({ success: true, count: vehicles.length, vehicles });
  } catch (error) {
    next(error);
  }
};

exports.getVehicle = async (req, res, next) => {
  try {
    // Contact details are only shared with the renter once a booking exists (see bookings).
    const vehicle = await Vehicle.findById(req.params.id)
      .populate('owner', 'firstName lastName profilePhoto verificationStatus createdAt')
      .populate('business', 'companyName logo');

    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });

    res.json({ success: true, vehicle });
  } catch (error) {
    next(error);
  }
};

exports.getMyVehicles = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.user._id }, { images: { $slice: 1 } }).sort('-createdAt');
    res.json({ success: true, count: vehicles.length, vehicles });
  } catch (error) {
    next(error);
  }
};

exports.createVehicle = async (req, res, next) => {
  try {
    const data = sanitizeVehicleInput(req.body);
    const error = validateVehicle(data);
    if (error) return res.status(400).json({ message: error });

    data.owner = req.user._id;
    // Listings go live immediately; admins can still reject them later.
    data.status = 'approved';

    if (req.user.role === 'business') {
      const business = await Business.findOne({ owner: req.user._id });
      if (business) data.business = business._id;
    }

    const vehicle = await Vehicle.create(data);
    if (data.business) await Business.findByIdAndUpdate(data.business, { $inc: { totalVehicles: 1 } });

    res.status(201).json({ success: true, vehicle });
  } catch (error) {
    next(error);
  }
};

exports.updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });

    if (!sameId(vehicle.owner, req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Nuk keni të drejtë ta ndryshoni këtë automjet' });
    }

    const data = sanitizeVehicleInput(req.body);
    const error = validateVehicle(data, { partial: true });
    if (error) return res.status(400).json({ message: error });

    Object.assign(vehicle, data);
    await vehicle.save();

    res.json({ success: true, vehicle });
  } catch (error) {
    next(error);
  }
};

exports.deleteVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });

    if (!sameId(vehicle.owner, req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Nuk keni të drejtë ta fshini këtë automjet' });
    }

    const openBookings = await Booking.countDocuments({ vehicle: vehicle._id, status: { $in: ['confirmed', 'active'] } });
    if (openBookings > 0) {
      return res.status(400).json({
        message: 'Ky automjet ka rezervime të pranuara ose aktive. Përfundoni ose anuloni ato para fshirjes.',
      });
    }

    await Booking.updateMany(
      { vehicle: vehicle._id, status: 'pending' },
      { status: 'cancelled', cancelledBy: 'owner', cancelReason: 'Automjeti u hoq nga platforma' }
    );

    if (vehicle.business) await Business.findByIdAndUpdate(vehicle.business, { $inc: { totalVehicles: -1 } });
    await vehicle.deleteOne();

    res.json({ success: true, message: 'Automjeti u fshi' });
  } catch (error) {
    next(error);
  }
};

exports.uploadImages = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });
    if (!sameId(vehicle.owner, req.user._id)) return res.status(403).json({ message: 'Nuk keni qasje' });

    const incoming = Array.isArray(req.body.images) ? req.body.images.filter(Boolean) : [];
    vehicle.images = vehicle.images.concat(incoming).slice(0, MAX_IMAGES);
    await vehicle.save();

    res.json({ success: true, images: vehicle.images });
  } catch (error) {
    next(error);
  }
};

exports.toggleAvailability = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });
    if (!sameId(vehicle.owner, req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Nuk keni qasje' });
    }

    vehicle.availability = !vehicle.availability;
    await vehicle.save();

    res.json({ success: true, availability: vehicle.availability, vehicle });
  } catch (error) {
    next(error);
  }
};
