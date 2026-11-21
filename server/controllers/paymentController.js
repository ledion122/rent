const Booking = require('../models/Booking');
const notify = require('../utils/notify');
const { sameId } = require('../utils/helpers');

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.includes('placeholder')) return null;
  return require('stripe')(key);
};

const PAYABLE_STATUSES = ['confirmed', 'active'];

exports.createPaymentIntent = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId).populate('vehicle', 'title');
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });
    if (!sameId(booking.user, req.user._id)) return res.status(403).json({ message: 'Nuk keni qasje' });
    if (booking.paymentStatus === 'paid') return res.status(400).json({ message: 'Rezervimi është paguar tashmë' });
    if (!PAYABLE_STATUSES.includes(booking.status)) {
      return res.status(400).json({ message: 'Mund të paguani pasi pronari ta pranojë rezervimin' });
    }

    const stripe = getStripe();
    if (!stripe) {
      return res.json({
        success: true,
        clientSecret: null,
        amount: booking.totalPrice,
        currency: 'eur',
        bookingId: booking._id,
        testMode: true,
        message: 'Pagesa online nuk është aktive. Paguani me para në dorë te pronari.',
      });
    }

    // Reuse an open intent so repeated clicks do not create duplicates.
    if (booking.stripePaymentIntentId) {
      const existing = await stripe.paymentIntents.retrieve(booking.stripePaymentIntentId);
      if (existing && existing.status !== 'canceled' && existing.status !== 'succeeded'
        && existing.amount === Math.round(booking.totalPrice * 100)) {
        return res.json({ success: true, clientSecret: existing.client_secret, amount: booking.totalPrice, currency: 'eur', bookingId: booking._id });
      }
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(booking.totalPrice * 100),
      currency: 'eur',
      description: `RentKosova – ${booking.vehicle?.title || 'rezervim'}`,
      metadata: { bookingId: booking._id.toString() },
    });

    booking.stripePaymentIntentId = paymentIntent.id;
    await booking.save();

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      amount: booking.totalPrice,
      currency: 'eur',
      bookingId: booking._id,
    });
  } catch (error) {
    next(error);
  }
};

exports.confirmPayment = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId).populate('vehicle', 'title owner');
    if (!booking) return res.status(404).json({ message: 'Rezervimi nuk u gjet' });
    if (!sameId(booking.user, req.user._id)) return res.status(403).json({ message: 'Nuk keni qasje' });
    if (booking.paymentStatus === 'paid') return res.json({ success: true, booking });

    const stripe = getStripe();
    if (!stripe || !booking.stripePaymentIntentId) {
      return res.status(400).json({ message: 'Nuk ka pagesë online për t\'u konfirmuar' });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(booking.stripePaymentIntentId);
    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ message: 'Pagesa nuk është kryer ende' });
    }

    booking.paymentStatus = 'paid';
    booking.paymentMethod = 'card';
    await booking.save();

    await notify(req, {
      user: booking.owner || booking.vehicle?.owner,
      type: 'payment',
      title: 'Pagesë e re',
      link: '/owner-dashboard',
      message: `U pagua online €${booking.totalPrice} për ${booking.vehicle?.title}.`,
      relatedId: booking._id,
    });

    res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

exports.getPaymentHistory = async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
      status: { $ne: 'cancelled' },
    })
      .populate('vehicle', 'title brand model images')
      .sort('-createdAt');
    res.json({ success: true, count: bookings.length, payments: bookings });
  } catch (error) {
    next(error);
  }
};

/** Stripe webhook handler – mounted with a raw body parser in server.js. */
exports.handleWebhook = async (req, res) => {
  const stripe = getStripe();
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(400).json({ message: 'Stripe webhook not configured' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ message: `Webhook Error: ${err.message}` });
  }

  try {
    if (event.type === 'payment_intent.succeeded') {
      const bookingId = event.data.object.metadata?.bookingId;
      if (bookingId) {
        await Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'paid', paymentMethod: 'card' });
      }
    }
  } catch (err) {
    console.error('Webhook processing error:', err.message);
  }

  res.json({ received: true });
};
