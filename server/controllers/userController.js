const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { pick } = require('../utils/helpers');
const { publicUser } = require('./authController');

exports.getProfile = async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const updates = pick(req.body, ['firstName', 'lastName', 'phone', 'profilePhoto']);
    if (updates.firstName !== undefined && !String(updates.firstName).trim()) {
      return res.status(400).json({ message: 'Emri nuk mund të jetë bosh' });
    }
    if (updates.lastName !== undefined && !String(updates.lastName).trim()) {
      return res.status(400).json({ message: 'Mbiemri nuk mund të jetë bosh' });
    }

    Object.assign(req.user, updates);
    await req.user.save({ validateBeforeSave: true });

    res.json({ success: true, user: publicUser(req.user) });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Fjalëkalimi i ri duhet të ketë të paktën 6 karaktere' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!currentPassword || !(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Fjalëkalimi aktual është i gabuar' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Fjalëkalimi u ndryshua me sukses' });
  } catch (error) {
    next(error);
  }
};

exports.uploadDriverLicense = async (req, res, next) => {
  try {
    const { frontImage, backImage } = req.body;
    if (!frontImage && !backImage) return res.status(400).json({ message: 'Ngarkoni të paktën një foto të patentës' });

    if (frontImage) req.user.driverLicense.frontImage = frontImage;
    if (backImage) req.user.driverLicense.backImage = backImage;
    req.user.driverLicense.verified = false;
    if (req.user.verificationStatus === 'rejected') req.user.verificationStatus = 'pending';
    await req.user.save({ validateBeforeSave: false });

    res.json({ success: true, driverLicense: req.user.driverLicense, user: publicUser(req.user) });
  } catch (error) {
    next(error);
  }
};

exports.getListings = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.user._id }).sort('-createdAt');
    res.json({ success: true, count: vehicles.length, vehicles });
  } catch (error) {
    next(error);
  }
};

exports.getBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('vehicle', 'title brand model images dailyPrice')
      .sort('-createdAt');
    res.json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const myVehicles = await Vehicle.find({ owner: req.user._id }).select('_id');
    const vehicleIds = myVehicles.map((v) => v._id);

    const open = await Booking.countDocuments({
      status: { $in: ['confirmed', 'active'] },
      $or: [{ user: req.user._id }, { vehicle: { $in: vehicleIds } }],
    });
    if (open > 0) {
      return res.status(400).json({
        message: 'Keni rezervime të pranuara ose aktive. Përfundojini ato para se ta fshini llogarinë.',
      });
    }

    await Booking.updateMany(
      { status: 'pending', $or: [{ user: req.user._id }, { vehicle: { $in: vehicleIds } }] },
      { status: 'cancelled', cancelReason: 'Llogaria u fshi' }
    );
    await Vehicle.deleteMany({ owner: req.user._id });
    await User.findByIdAndDelete(req.user._id);

    res.json({ success: true, message: 'Llogaria u fshi' });
  } catch (error) {
    next(error);
  }
};
