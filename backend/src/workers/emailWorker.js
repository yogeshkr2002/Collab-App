const { Worker } = require("bullmq");

const emailWorker = new Worker(
  "email",
  async (job) => {
    const { to, subject, template, data } = job.data;

    console.log(`Sending email to ${to}: ${subject}`);

    try {
      // Simulate email sending
      await sendEmail(to, subject, template, data);

      return { success: true, to, subject };
    } catch (error) {
      console.error(`Email sending failed to ${to}:`, error);
      throw error;
    }
  },
  {
    connection: {
      url: process.env.REDIS_URL || "redis://localhost:6379",
    },
    concurrency: 2, // Lower concurrency for email to avoid spam filters
  },
);

// Email sending function
async function sendEmail(to, subject, template, data) {
  // In a real application, you would integrate with:
  // - SendGrid
  // - AWS SES
  // - Mailgun
  // - Nodemailer with SMTP

  console.log(`📧 Sending email:`);
  console.log(`   To: ${to}`);
  console.log(`   Subject: ${subject}`);
  console.log(`   Template: ${template}`);
  console.log(`   Data:`, data);

  // Simulate email sending delay
  await new Promise((resolve) => setTimeout(resolve, 100));

  // Simulate different email types
  switch (template) {
    case "welcome":
      console.log(`Welcome email sent to ${to}`);
      break;

    case "room-invitation":
      console.log(`Room invitation sent to ${to} for room: ${data.roomName}`);
      break;

    case "password-reset":
      console.log(`Password reset email sent to ${to}`);
      break;

    case "daily-digest":
      console.log(`Daily activity digest sent to ${to}`);
      break;

    default:
      console.log(`Generic email sent to ${to}`);
  }

  return { delivered: true };
}

// Event handlers
emailWorker.on("completed", (job) => {
  console.log(`Email job ${job.id} completed - sent to ${job.data.to}`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`Email job ${job.id} failed - ${job.data.to}:`, err.message);
});

module.exports = emailWorker;
