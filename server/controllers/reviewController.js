const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const notify = require('../utils/notify');
const { sameId } = require('../utils/helpers');

const recalcVehicleRating = async (vehicleId) => {
  const [stats] = await Review.aggregate([
    { $match: { vehicle: vehicleId } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Vehicle.findByIdAndUpdate(vehicleId, {
    rating: stats ? Math.round(stats.avg * 10) / 10 : 0,
    numReviews: stats ? stats.count : 0,
  });
};

exports.createReview = async (req, res, next) => {
  try {
    const { booking: bookingId, comment } = req.body;
    const rating = Number(req.body.rating);

    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Zgjidhni një vlerësim nga 1 deri 5' });

    const booking = await Booking.findById(bookingId).populate('vehicle', 'title owner');
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });
    if (!sameId(booking.user, req.user._id)) return res.status(403).json({ message: 'Nuk keni qasje' });
    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'Mund të vlerësoni vetëm pasi qiraja të ketë përfunduar' });
    }

    // The vehicle always comes from the booking, so a review cannot be attached to another car.
    const vehicleId = booking.vehicle._id;
    const existing = await Review.findOne({ user: req.user._id, vehicle: vehicleId });
    if (existing) return res.status(400).json({ message: 'Keni vlerësuar tashmë këtë automjet' });

    const review = await Review.create({
      user: req.user._id,
      vehicle: vehicleId,
      booking: booking._id,
      rating,
      comment: comment ? String(comment).slice(0, 1000) : '',
    });

    await recalcVehicleRating(vehicleId);

    await notify(req, {
      user: booking.vehicle.owner,
      type: 'review',
      title: 'Vlerësim i ri',
      link: '/vehicles/' + vehicleId,
      message: `${req.user.firstName} vlerësoi ${booking.vehicle.title} me ${rating}/5.`,
      relatedId: vehicleId,
    });

    const populated = await Review.findById(review._id).populate('user', 'firstName lastName profilePhoto');
    res.status(201).json({ success: true, review: populated });
  } catch (error) {
    next(error);
  }
};

exports.getVehicleReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ vehicle: req.params.vehicleId })
      .populate('user', 'firstName lastName profilePhoto')
      .sort('-createdAt');

    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    res.json({ success: true, count: reviews.length, averageRating: Math.round(avg * 10) / 10, reviews });
  } catch (error) {
    next(error);
  }
};

exports.getUserReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ user: req.params.userId })
      .populate('vehicle', 'title brand model images')
      .sort('-createdAt');
    res.json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Vlerësimi nuk u gjet' });
    if (!sameId(review.user, req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Nuk keni qasje' });
    }

    const vehicleId = review.vehicle;
    await review.deleteOne();
    await recalcVehicleRating(vehicleId);

    res.json({ success: true, message: 'Vlerësimi u fshi' });
  } catch (error) {
    next(error);
  }
};
