const nodemailer = require('nodemailer');

// Re-use main email service transporter
const { sendEmail } = require('./email.service');

const base = (content) => `
<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>
  body{background:#0f0f13;font-family:'Segoe UI',sans-serif;color:#E8E4DF}
  .wrap{max-width:560px;margin:0 auto;padding:32px 16px}
  .card{background:#1a1a24;border:1px solid #2a2a3a;border-radius:20px;overflow:hidden}
  .hdr{background:linear-gradient(135deg,#FF6B35,#FF3D00);padding:24px 32px;text-align:center}
  .hdr-title{color:white;font-size:22px;font-weight:800}
  .body{padding:28px 32px}
  .text{font-size:14px;color:#aaa;line-height:1.7;margin-bottom:16px}
  .box{background:#0A0A0D;border:1px solid #2a2a3a;border-radius:12px;padding:16px 20px;margin:16px 0}
  .btn{display:inline-block;background:linear-gradient(135deg,#FF6B35,#FF3D00);color:white!important;text-decoration:none;padding:13px 28px;border-radius:12px;font-weight:700;font-size:14px}
  .btn-center{text-align:center;margin:20px 0}
  .badge-green{display:inline-block;background:rgba(56,239,125,0.15);color:#38ef7d;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700}
  .badge-orange{display:inline-block;background:rgba(255,107,53,0.15);color:#FF6B35;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700}
  .ftr{background:#111118;padding:16px 32px;text-align:center;font-size:11px;color:#444}
</style></head>
<body><div class="wrap"><div class="card">
<div class="hdr"><div style="font-size:32px;margin-bottom:4px">⚡</div><div class="hdr-title">SkillBazar</div></div>
<div class="body">${content}</div>
<div class="ftr">SkillBazar · Pakistan's #1 Freelance Platform</div>
</div></div></body></html>`.replace('${content}', content);

// ── Order Started ────────────────────────────────────────────────
exports.sendOrderStartedEmail = (buyer, order) => {
  if (!process.env.EMAIL_USER) return;
  require('./email.service').sendEmail?.({
    to: buyer.email,
    subject: '▶️ Your Order Has Started!',
    html: base(`
      <p style="font-size:16px;font-weight:700;margin-bottom:12px">Order Started! ▶️</p>
      <p class="text">Great news! Your seller has accepted and started working on your order.</p>
      <div class="box">
        <p style="font-size:12px;color:#555;margin-bottom:4px">Order ID</p>
        <p style="font-weight:700">#${order._id?.toString().slice(-6).toUpperCase()}</p>
        <p style="font-size:12px;color:#555;margin-top:10px;margin-bottom:4px">Due Date</p>
        <p style="font-weight:700;color:#FF6B35">${order.dueDate ? new Date(order.dueDate).toLocaleDateString() : 'As agreed'}</p>
      </div>
      <div class="btn-center"><a href="http://localhost:3000" class="btn">Track Order →</a></div>
    `),
  });
};

// ── Delivery Submitted ───────────────────────────────────────────
exports.sendDeliveryEmail = (buyer, order, gig, fileCount) => {
  if (!process.env.EMAIL_USER) return;
  require('./email.service').sendEmail?.({
    to: buyer.email,
    subject: `📦 Delivery Ready — ${gig?.title || 'Your Order'}`,
    html: base(`
      <p style="font-size:16px;font-weight:700;margin-bottom:12px">Your Delivery is Ready! 📦</p>
      <p class="text">Your seller has submitted the delivery for <strong>${gig?.title}</strong>. Please review and either accept or request a revision.</p>
      <div class="box">
        <p style="font-size:12px;color:#555;margin-bottom:4px">Files Delivered</p>
        <p style="font-weight:700;color:#FF6B35">${fileCount} file${fileCount !== 1 ? 's' : ''}</p>
        <p style="font-size:12px;color:#555;margin-top:10px;margin-bottom:4px">Order ID</p>
        <p style="font-weight:700">#${order._id?.toString().slice(-6).toUpperCase()}</p>
        <p style="font-size:12px;color:#555;margin-top:10px;margin-bottom:4px">Revisions Remaining</p>
        <p style="font-weight:700">${order.revisionsAllowed - (order.revisionsUsed||0)} of ${order.revisionsAllowed}</p>
      </div>
      <p class="text">If you are satisfied, click Accept to release the payment to the seller. If changes are needed, you can request a revision.</p>
      <div class="btn-center"><a href="http://localhost:3000" class="btn">Review Delivery →</a></div>
    `),
  });
};

// ── Revision Requested ───────────────────────────────────────────
exports.sendRevisionRequestEmail = (seller, order, gig, revisionMessage, used, allowed) => {
  if (!process.env.EMAIL_USER) return;
  require('./email.service').sendEmail?.({
    to: seller.email,
    subject: `🔄 Revision Requested — ${gig?.title || 'Your Order'}`,
    html: base(`
      <p style="font-size:16px;font-weight:700;margin-bottom:12px">Revision Requested 🔄</p>
      <p class="text">The buyer has requested a revision for <strong>${gig?.title}</strong>.</p>
      <div class="box">
        <p style="font-size:12px;color:#555;margin-bottom:6px">Buyer's Feedback</p>
        <p style="font-style:italic;color:#ddd;font-size:14px;line-height:1.6">"${revisionMessage}"</p>
      </div>
      <div class="box">
        <p style="font-size:12px;color:#555;margin-bottom:4px">Revisions Used</p>
        <p style="font-weight:700;color:#FF6B35">${used} of ${allowed}</p>
      </div>
      <div class="btn-center"><a href="http://localhost:3000" class="btn">Submit Revision →</a></div>
    `),
  });
};
