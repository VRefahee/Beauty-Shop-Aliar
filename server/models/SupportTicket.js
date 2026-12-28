import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    subject: { type: String, default: 'پیام عمومی' },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'answered', 'closed'],
      default: 'pending',
    },
    reply: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('SupportTicket', supportTicketSchema);