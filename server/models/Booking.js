const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    endDate: { type: Date, required: [true, 'End date is required'] },
    days: { type: Number, default: 0 },
    dailyPrice: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    insuranceCost: { type: Number, default: 0 },
    totalPrice: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'active', 'completed', 'cancelled'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending',
    },
    paymentMethod: { type: String, enum: ['cash', 'card'], default: 'cash' },
    stripePaymentIntentId: { type: String },
    pickupLocation: { type: String },
    returnLocation: { type: String },
    insurance: { type: Boolean, default: false },
    message: { type: String, maxlength: 500 },
    cancelledBy: { type: String, enum: ['renter', 'owner', 'admin'] },
    cancelReason: { type: String, maxlength: 300 },
    driverInfo: {
      firstName: String,
      lastName: String,
      phone: String,
      email: String,
      licenseNumber: String,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ vehicle: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
