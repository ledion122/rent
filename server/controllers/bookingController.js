const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const notify = require('../utils/notify');
const { calculateBookingPrice, toDay, sameId, formatDate } = require('../utils/helpers');
const { sendBookingConfirmation, sendNotification, escapeHtml } = require('../services/emailService');

const VEHICLE_FIELDS = { title: 1, brand: 1, model: 1, year: 1, dailyPrice: 1, location: 1, owner: 1, images: { $slice: 1 } };
const PERSON_FIELDS = 'firstName lastName email phone profilePhoto';

const populateBooking = (query) =>
  query
    .populate({ path: 'vehicle', select: VEHICLE_FIELDS, populate: { path: 'owner', select: PERSON_FIELDS } })
    .populate('user', PERSON_FIELDS);

const ownerIdOf = (booking) => booking.owner || (booking.vehicle && booking.vehicle.owner);

const isOwner = (booking, user) => sameId(ownerIdOf(booking), user._id);
const isRenter = (booking, user) => sameId(booking.user, user._id);
const isAdmin = (user) => user.role === 'admin';

/** Find an overlapping booking. Back-to-back rentals (return day = next pickup day) are allowed. */
const BLOCKING_STATUSES = ['confirmed', 'active'];

const findOverlap = (vehicleId, start, end, { excludeId, statuses = BLOCKING_STATUSES, user } = {}) => {
  const filter = {
    vehicle: vehicleId,
    status: { $in: statuses },
    startDate: { $lt: end },
    endDate: { $gt: start },
  };
  if (excludeId) filter._id = { $ne: excludeId };
  if (user) filter.user = user;
  return Booking.findOne(filter);
};

const loadBooking = async (id) => {
  const booking = await Booking.findById(id).populate('vehicle', 'title owner');
  return booking;
};

exports.getQuote = async (req, res, next) => {
  try {
    const { vehicle: vehicleId, startDate, endDate, insurance } = req.query;
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });
    const price = calculateBookingPrice(vehicle, startDate, endDate, insurance === 'true');
    res.json({ success: true, quote: price });
  } catch (error) {
    next(error);
  }
};

exports.createBooking = async (req, res, next) => {
  try {
    const {
      vehicle: vehicleId, startDate, endDate, pickupLocation, returnLocation,
      insurance, driverInfo, paymentMethod, message,
    } = req.body;

    const start = toDay(startDate);
    const end = toDay(endDate);
    const today = toDay(new Date());

    if (!start || !end) return res.status(400).json({ message: 'Zgjidhni datat e marrjes dhe kthimit' });
    if (start < today) return res.status(400).json({ message: 'Data e marrjes nuk mund të jetë në të kaluarën' });
    if (end <= start) return res.status(400).json({ message: 'Data e kthimit duhet të jetë pas datës së marrjes' });

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Automjeti nuk u gjet' });
    if (vehicle.status !== 'approved' || !vehicle.availability) {
      return res.status(400).json({ message: 'Ky automjet nuk është në dispozicion për momentin' });
    }
    if (sameId(vehicle.owner, req.user._id)) {
      return res.status(400).json({ message: 'Nuk mund të rezervoni automjetin tuaj' });
    }

    // Pending requests from other renters do not block: the owner picks one and the rest are declined.
    const overlap = await findOverlap(vehicle._id, start, end);
    if (overlap) {
      return res.status(409).json({
        message: `Automjeti është i zënë nga ${formatDate(overlap.startDate)} deri ${formatDate(overlap.endDate)}`,
      });
    }

    const ownRequest = await findOverlap(vehicle._id, start, end, { statuses: ['pending'], user: req.user._id });
    if (ownRequest) {
      return res.status(409).json({ message: 'Keni dërguar tashmë një kërkesë për këto data' });
    }

    const price = calculateBookingPrice(vehicle, start, end, Boolean(insurance));

    const booking = await Booking.create({
      user: req.user._id,
      vehicle: vehicle._id,
      owner: vehicle.owner,
      startDate: start,
      endDate: end,
      days: price.days,
      dailyPrice: vehicle.dailyPrice,
      subtotal: price.subtotal,
      discount: price.discount,
      insuranceCost: price.insuranceCost,
      totalPrice: price.total,
      pickupLocation: pickupLocation || vehicle.location,
      returnLocation: returnLocation || vehicle.location,
      insurance: Boolean(insurance),
      paymentMethod: paymentMethod === 'card' ? 'card' : 'cash',
      message: message ? String(message).slice(0, 500) : undefined,
      driverInfo,
    });

    await notify(req, {
      user: vehicle.owner,
      title: 'Kërkesë e re për rezervim',
      link: '/owner-dashboard',
      message: `${req.user.firstName} ${req.user.lastName} kërkon ${vehicle.title} nga ${formatDate(start)} deri ${formatDate(end)}.`,
      relatedId: booking._id,
    });

    const owner = await User.findById(vehicle.owner);
    if (owner && owner.email) {
      sendNotification(
        owner.email,
        'Kërkesë e re për rezervim',
        `<p>${escapeHtml(req.user.firstName)} ${escapeHtml(req.user.lastName)} ka kërkuar <b>${escapeHtml(vehicle.title)}</b> nga ${formatDate(start)} deri ${formatDate(end)} (€${price.total}).</p><p>Hyni në panelin e pronarit për ta pranuar ose refuzuar.</p>`
      );
    }

    const populated = await populateBooking(Booking.findById(booking._id));
    res.status(201).json({ success: true, booking: populated });
  } catch (error) {
    next(error);
  }
};

exports.getBookings = async (req, res, next) => {
  try {
    const filter = {};
    const asOwner = req.query.asOwner === 'true' || req.query.asOwner === true;

    if (asOwner) {
      const vehicles = await Vehicle.find({ owner: req.user._id }).select('_id');
      filter.vehicle = { $in: vehicles.map((v) => v._id) };
    } else if (req.query.all === 'true' && isAdmin(req.user)) {
      // admin overview: no filter
    } else {
      filter.user = req.user._id;
    }

    if (req.query.status) filter.status = req.query.status;

    const bookings = await populateBooking(Booking.find(filter).sort('-createdAt'));
    res.json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

exports.getBooking = async (req, res, next) => {
  try {
    const booking = await populateBooking(Booking.findById(req.params.id));
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });

    if (!isRenter(booking, req.user) && !isOwner(booking, req.user) && !isAdmin(req.user)) {
      return res.status(403).json({ message: 'Nuk keni qasje në këtë rezervim' });
    }

    res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

const refundIfPaid = async (booking) => {
  if (booking.paymentStatus !== 'paid') return;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (booking.paymentMethod === 'card' && booking.stripePaymentIntentId && stripeKey && !stripeKey.includes('placeholder')) {
    try {
      const stripe = require('stripe')(stripeKey);
      await stripe.refunds.create({ payment_intent: booking.stripePaymentIntentId });
    } catch (err) {
      console.error('Stripe refund failed:', err.message);
    }
  }
  booking.paymentStatus = 'refunded';
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await loadBooking(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });

    const renter = isRenter(booking, req.user);
    const owner = isOwner(booking, req.user);
    if (!renter && !owner && !isAdmin(req.user)) {
      return res.status(403).json({ message: 'Nuk keni të drejtë ta anuloni këtë rezervim' });
    }

    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({
        message: booking.status === 'active'
          ? 'Qiraja ka filluar. Pronari duhet ta përfundojë kur të kthehet automjeti.'
          : 'Ky rezervim nuk mund të anulohet',
      });
    }

    booking.status = 'cancelled';
    booking.cancelledBy = owner ? 'owner' : renter ? 'renter' : 'admin';
    booking.cancelReason = req.body?.reason ? String(req.body.reason).slice(0, 300) : undefined;
    await refundIfPaid(booking);
    await booking.save();

    const vehicleTitle = booking.vehicle?.title || 'automjetin';
    if (owner) {
      await notify(req, {
        user: booking.user,
        title: 'Rezervimi u refuzua',
        link: '/dashboard',
        message: `Pronari anuloi rezervimin për ${vehicleTitle}.${booking.cancelReason ? ` Arsyeja: ${booking.cancelReason}` : ''}`,
        relatedId: booking._id,
      });
    } else {
      await notify(req, {
        user: ownerIdOf(booking),
        title: 'Rezervimi u anulua',
        link: '/owner-dashboard',
        message: `${req.user.firstName} anuloi rezervimin për ${vehicleTitle}.`,
        relatedId: booking._id,
      });
    }

    const populated = await populateBooking(Booking.findById(booking._id));
    res.json({ success: true, booking: populated });
  } catch (error) {
    next(error);
  }
};

/** Owner-only status transition helper. */
const ownerTransition = (from, to, notification) => async (req, res, next) => {
  try {
    const booking = await loadBooking(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });

    if (!isOwner(booking, req.user) && !isAdmin(req.user)) {
      return res.status(403).json({ message: 'Vetëm pronari mund ta bëjë këtë veprim' });
    }
    if (booking.status !== from) {
      return res.status(400).json({ message: `Rezervimi duhet të jetë "${from}" për këtë veprim` });
    }

    if (to === 'confirmed') {
      const overlap = await findOverlap(booking.vehicle._id, booking.startDate, booking.endDate, { excludeId: booking._id });
      if (overlap) {
        return res.status(409).json({ message: 'Keni një rezervim tjetër të konfirmuar për këto data' });
      }
    }

    booking.status = to;
    if (to === 'completed' && booking.paymentMethod === 'cash' && req.body?.markPaid) {
      booking.paymentStatus = 'paid';
    }
    await booking.save();

    if (notification) {
      await notify(req, {
        user: booking.user,
        title: notification.title,
        link: '/dashboard',
        message: notification.message(booking),
        relatedId: booking._id,
      });
    }

    if (to === 'confirmed') {
      const renter = await User.findById(booking.user);
      if (renter) {
        sendBookingConfirmation(renter.email, {
          vehicleTitle: booking.vehicle?.title,
          startDate: booking.startDate,
          endDate: booking.endDate,
          totalPrice: booking.totalPrice,
        }, renter.firstName);
      }

      // Auto-decline other pending requests that clash with the accepted one.
      const clashing = await Booking.find({
        _id: { $ne: booking._id },
        vehicle: booking.vehicle._id,
        status: 'pending',
        startDate: { $lt: booking.endDate },
        endDate: { $gt: booking.startDate },
      });
      for (const other of clashing) {
        other.status = 'cancelled';
        other.cancelledBy = 'owner';
        other.cancelReason = 'Automjeti u rezervua nga dikush tjetër për këto data';
        await refundIfPaid(other);
        await other.save();
        await notify(req, {
          user: other.user,
          title: 'Rezervimi nuk u pranua',
          link: '/dashboard',
          message: `${booking.vehicle?.title} u rezervua nga dikush tjetër për këto data.`,
          relatedId: other._id,
        });
      }
    }

    const populated = await populateBooking(Booking.findById(booking._id));
    res.json({ success: true, booking: populated });
  } catch (error) {
    next(error);
  }
};

exports.confirmBooking = ownerTransition('pending', 'confirmed', {
  title: 'Rezervimi u pranua',
  message: (b) => `Pronari pranoi rezervimin për ${b.vehicle?.title}. Marrja: ${formatDate(b.startDate)}.`,
});

exports.startRental = ownerTransition('confirmed', 'active', {
  title: 'Qiraja filloi',
  message: (b) => `Morët ${b.vehicle?.title}. Kthimi: ${formatDate(b.endDate)}. Udhëtim të mbarë!`,
});

exports.completeBooking = ownerTransition('active', 'completed', {
  title: 'Qiraja përfundoi',
  message: (b) => `Faleminderit që përdorët ${b.vehicle?.title}. Lini një vlerësim për automjetin!`,
});

exports.getVehicleBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      vehicle: req.params.vehicleId,
      status: { $in: ['confirmed', 'active'] },
      endDate: { $gte: toDay(new Date()) },
    })
      .select('startDate endDate status')
      .sort('startDate');

    res.json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
};

exports.updatePaymentMethod = async (req, res, next) => {
  try {
    const { paymentMethod } = req.body;
    if (!['cash', 'card'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Mënyra e pagesës duhet të jetë cash ose kartë' });
    }

    const booking = await loadBooking(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });

    if (!isOwner(booking, req.user) && !isRenter(booking, req.user) && !isAdmin(req.user)) {
      return res.status(403).json({ message: 'Nuk keni qasje' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Rezervimi është paguar tashmë' });
    }
    if (['completed', 'cancelled'].includes(booking.status)) {
      return res.status(400).json({ message: 'Nuk mund të ndryshohet pagesa për rezervime të mbyllura' });
    }

    booking.paymentMethod = paymentMethod;
    await booking.save();

    const populated = await populateBooking(Booking.findById(booking._id));
    res.json({ success: true, booking: populated });
  } catch (error) {
    next(error);
  }
};

exports.markAsPaid = async (req, res, next) => {
  try {
    const booking = await loadBooking(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });

    if (!isOwner(booking, req.user) && !isAdmin(req.user)) {
      return res.status(403).json({ message: 'Vetëm pronari mund ta shënojë pagesën' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Është shënuar si e paguar tashmë' });
    }
    if (!['confirmed', 'active', 'completed'].includes(booking.status)) {
      return res.status(400).json({ message: 'Pagesa mund të shënohet vetëm për rezervime të pranuara' });
    }

    booking.paymentStatus = 'paid';
    if (!booking.paymentMethod) booking.paymentMethod = 'cash';
    await booking.save();

    await notify(req, {
      user: booking.user,
      type: 'payment',
      title: 'Pagesa u konfirmua',
      link: '/dashboard',
      message: `Pronari konfirmoi pagesën për ${booking.vehicle?.title}.`,
      relatedId: booking._id,
    });

    const populated = await populateBooking(Booking.findById(booking._id));
    res.json({ success: true, booking: populated });
  } catch (error) {
    next(error);
  }
};
