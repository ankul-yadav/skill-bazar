const nodemailer = require('nodemailer');

// ── Transporter ───────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
  port:   Number(process.env.EMAIL_PORT) || 587,
  secure: false,   // true for port 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify connection on startup (non-blocking)
transporter.verify().then(() => {
  console.log('✅ Email service connected!');
}).catch(err => {
  console.warn('⚠️  Email service not configured:', err.message);
});

// ── Base HTML template ────────────────────────────────────────────
const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>SkillBazar</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0f0f13; font-family: 'Segoe UI', Arial, sans-serif; color: #E8E4DF; }
    .wrapper { max-width: 560px; margin: 0 auto; padding: 32px 16px; }
    .card { background: #1a1a24; border: 1px solid #2a2a3a; border-radius: 20px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #FF6B35, #FF3D00); padding: 28px 32px; text-align: center; }
    .header-logo { font-size: 36px; margin-bottom: 6px; }
    .header-title { color: white; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
    .header-sub { color: rgba(255,255,255,0.8); font-size: 13px; margin-top: 4px; }
    .body { padding: 28px 32px; }
    .greeting { font-size: 16px; font-weight: 700; margin-bottom: 12px; color: #F0EDE8; }
    .text { font-size: 14px; color: #aaa; line-height: 1.7; margin-bottom: 16px; }
    .highlight-box { background: #0A0A0D; border: 1px solid #2a2a3a; border-radius: 12px; padding: 16px 20px; margin: 20px 0; }
    .highlight-label { font-size: 11px; color: #555; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
    .highlight-value { font-size: 20px; font-weight: 800; color: #FF6B35; }
    .btn { display: inline-block; background: linear-gradient(135deg, #FF6B35, #FF3D00); color: white !important; text-decoration: none; padding: 13px 28px; border-radius: 12px; font-weight: 700; font-size: 14px; margin: 8px 0; border-radius: 12px; }
    .btn-center { text-align: center; margin: 20px 0; }
    .divider { border: none; border-top: 1px solid #2a2a3a; margin: 20px 0; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1e1e2e; font-size: 13px; }
    .info-label { color: #666; }
    .info-value { color: #E8E4DF; font-weight: 600; }
    .footer { background: #111118; padding: 20px 32px; text-align: center; }
    .footer-text { font-size: 11px; color: #444; line-height: 1.8; }
    .footer-link { color: #FF6B35; text-decoration: none; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; }
    .badge-success { background: rgba(56,239,125,0.15); color: #38ef7d; }
    .badge-warning { background: rgba(255,193,7,0.15); color: #ffc107; }
    .badge-info    { background: rgba(0,198,255,0.15); color: #00C6FF; }
    .badge-danger  { background: rgba(255,68,68,0.15); color: #ff6b6b; }
    .escrow-box { background: rgba(0,198,255,0.06); border: 1px solid rgba(0,198,255,0.2); border-radius: 10px; padding: 12px 16px; margin: 12px 0; font-size: 13px; color: #00C6FF; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="header">
        <div class="header-logo">⚡</div>
        <div class="header-title">SkillBazar</div>
        <div class="header-sub">Pakistan's #1 Freelance Platform</div>
      </div>
      <div class="body">
        ${content}
      </div>
      <div class="footer">
        <p class="footer-text">
          You are receiving this email because you have an account on SkillBazar.<br/>
          <a href="#" class="footer-link">Unsubscribe</a> &nbsp;·&nbsp;
          <a href="#" class="footer-link">Privacy Policy</a> &nbsp;·&nbsp;
          <a href="#" class="footer-link">Help Center</a>
        </p>
      </div>
    </div>
  </div>
</body>
</html>
`.replace('${content}', content);

// ── Send helper ───────────────────────────────────────────────────
const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`[Email skipped — not configured] To: ${to} | Subject: ${subject}`);
    return;
  }
  try {
    const info = await transporter.sendMail({
      from:    process.env.EMAIL_FROM || 'SkillBazar <no-reply@skillbazar.pk>',
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent: ${info.messageId} → ${to}`);
  } catch (err) {
    console.error(`❌ Email failed to ${to}:`, err.message);
    // Never throw — email failure should not break the main flow
  }
};

// ════════════════════════════════════════════════════════════════════
// EMAIL TEMPLATES
// ════════════════════════════════════════════════════════════════════

/**
 * Welcome email after registration
 */
exports.sendWelcomeEmail = (user) => sendEmail({
  to:      user.email,
  subject: '🎉 Welcome to SkillBazar!',
  html: baseTemplate(`
    <p class="greeting">Welcome, ${user.name}! 👋</p>
    <p class="text">
      You have successfully joined <strong>SkillBazar</strong> — Pakistan's #1 freelance marketplace.
      Whether you want to sell your skills or hire top talent, you are in the right place!
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Username</span><span class="info-value">@${user.username}</span></div>
      <div class="info-row"><span class="info-label">Account Type</span><span class="info-value">${user.role === 'both' ? 'Buyer & Seller' : user.role === 'seller' ? 'Seller' : 'Buyer'}</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Referral Code</span><span class="info-value">${user.referralCode}</span></div>
    </div>
    <p class="text">
      Share your referral code with friends — both of you get <strong style="color:#FF6B35">Rs 500</strong> when they join!
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">Explore SkillBazar →</a>
    </div>
    <hr class="divider"/>
    <p class="text" style="font-size:12px; color:#555;">
      💡 Tip: Complete your profile to appear higher in search results and attract more clients.
    </p>
  `),
});

/**
 * New order received — sent to SELLER
 */
exports.sendNewOrderEmail = (seller, buyer, order, gig) => sendEmail({
  to:      seller.email,
  subject: `🛒 New Order — ${gig.title}`,
  html: baseTemplate(`
    <p class="greeting">Great news, ${seller.name}! 🎉</p>
    <p class="text">
      You have received a new order. Get started right away to deliver on time!
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Order ID</span><span class="info-value">#${order._id.toString().slice(-6).toUpperCase()}</span></div>
      <div class="info-row"><span class="info-label">Gig</span><span class="info-value">${gig.title}</span></div>
      <div class="info-row"><span class="info-label">Buyer</span><span class="info-value">${buyer.name}</span></div>
      <div class="info-row"><span class="info-label">Amount</span><span class="info-value" style="color:#FF6B35">Rs ${order.finalPrice.toLocaleString()}</span></div>
      <div class="info-row"><span class="info-label">Delivery</span><span class="info-value">${gig.delivery || '5 days'}</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Status</span><span class="badge badge-info">In Escrow</span></div>
    </div>
    <div class="escrow-box">
      🔒 <strong>Escrow Protected:</strong> Rs ${order.finalPrice.toLocaleString()} is securely held.
      You will receive payment after the buyer confirms delivery.
    </div>
    ${order.requirements ? `<p class="text"><strong>Buyer's requirements:</strong><br/>${order.requirements}</p>` : ''}
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">View Order →</a>
    </div>
  `),
});

/**
 * Order confirmation — sent to BUYER
 */
exports.sendOrderConfirmEmail = (buyer, seller, order, gig) => sendEmail({
  to:      buyer.email,
  subject: `✅ Order Confirmed — ${gig.title}`,
  html: baseTemplate(`
    <p class="greeting">Your order is confirmed, ${buyer.name}! ✅</p>
    <p class="text">
      Your payment is safely held in escrow. The seller will begin working on your order shortly.
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Order ID</span><span class="info-value">#${order._id.toString().slice(-6).toUpperCase()}</span></div>
      <div class="info-row"><span class="info-label">Service</span><span class="info-value">${gig.title}</span></div>
      <div class="info-row"><span class="info-label">Seller</span><span class="info-value">${seller.name}</span></div>
      <div class="info-row"><span class="info-label">Amount Paid</span><span class="info-value" style="color:#FF6B35">Rs ${order.finalPrice.toLocaleString()}</span></div>
      ${order.discount > 0 ? `<div class="info-row"><span class="info-label">Discount Applied</span><span class="info-value badge badge-success">${order.discount}% OFF</span></div>` : ''}
      <div class="info-row" style="border:none"><span class="info-label">Expected Delivery</span><span class="info-value">${gig.delivery || '5 days'}</span></div>
    </div>
    <div class="escrow-box">
      🔒 <strong>Escrow Protection:</strong> Your Rs ${order.finalPrice.toLocaleString()} is safe.
      Release payment only after you are satisfied with the delivered work.
    </div>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">Track Your Order →</a>
    </div>
  `),
});

/**
 * Payment released — sent to SELLER
 */
exports.sendPaymentReleasedEmail = (seller, order, amount) => sendEmail({
  to:      seller.email,
  subject: `💰 Payment Released — Rs ${amount.toLocaleString()}`,
  html: baseTemplate(`
    <p class="greeting">Payment received, ${seller.name}! 💰</p>
    <p class="text">
      The buyer has confirmed delivery and released your payment. The funds are now in your wallet.
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Order ID</span><span class="info-value">#${order._id.toString().slice(-6).toUpperCase()}</span></div>
      <div class="info-row"><span class="info-label">Amount Released</span><span class="info-value" style="color:#38ef7d; font-size:24px">Rs ${amount.toLocaleString()}</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Status</span><span class="badge badge-success">Completed</span></div>
    </div>
    <p class="text">
      You can withdraw your earnings to JazzCash or EasyPaisa anytime from the Payments section.
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">Go to Payments →</a>
    </div>
  `),
});

/**
 * Order cancelled — sent to BOTH buyer and seller
 */
exports.sendOrderCancelledEmail = (recipient, order, role) => sendEmail({
  to:      recipient.email,
  subject: `❌ Order Cancelled — #${order._id.toString().slice(-6).toUpperCase()}`,
  html: baseTemplate(`
    <p class="greeting">Order Cancelled</p>
    <p class="text">
      ${role === 'buyer'
        ? `Your order has been cancelled. A full refund of <strong style="color:#FF6B35">Rs ${order.finalPrice.toLocaleString()}</strong> will be returned to your wallet within 2-3 business days.`
        : `An order has been cancelled by the buyer. The escrow funds have been returned to them.`
      }
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Order ID</span><span class="info-value">#${order._id.toString().slice(-6).toUpperCase()}</span></div>
      <div class="info-row"><span class="info-label">Amount</span><span class="info-value">Rs ${order.finalPrice.toLocaleString()}</span></div>
      ${order.cancelReason ? `<div class="info-row" style="border:none"><span class="info-label">Reason</span><span class="info-value">${order.cancelReason}</span></div>` : ''}
    </div>
    <p class="text" style="font-size:12px; color:#555;">
      If you have any questions, please contact our support team.
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">Go to Dashboard →</a>
    </div>
  `),
});

/**
 * Dispute raised — sent to BOTH buyer and seller
 */
exports.sendDisputeEmail = (recipient, order, role) => sendEmail({
  to:      recipient.email,
  subject: `🛡️ Dispute Filed — Order #${order._id.toString().slice(-6).toUpperCase()}`,
  html: baseTemplate(`
    <p class="greeting">Dispute Notification</p>
    <p class="text">
      ${role === 'buyer'
        ? `Your dispute for order <strong>#${order._id.toString().slice(-6).toUpperCase()}</strong> has been filed successfully. Our team will review it within 24-48 hours.`
        : `A dispute has been raised against your order <strong>#${order._id.toString().slice(-6).toUpperCase()}</strong>. Please check your dashboard and respond.`
      }
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Order ID</span><span class="info-value">#${order._id.toString().slice(-6).toUpperCase()}</span></div>
      <div class="info-row"><span class="info-label">Amount in Dispute</span><span class="info-value">Rs ${order.finalPrice.toLocaleString()}</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Reason</span><span class="info-value">${order.disputeReason || 'Not specified'}</span></div>
    </div>
    <div class="escrow-box">
      🔒 Funds remain in escrow until the dispute is resolved by our team.
    </div>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">View Dispute →</a>
    </div>
  `),
});

/**
 * Withdrawal request confirmation
 */
exports.sendWithdrawalEmail = (user, amount, method) => sendEmail({
  to:      user.email,
  subject: `💸 Withdrawal Request — Rs ${amount.toLocaleString()}`,
  html: baseTemplate(`
    <p class="greeting">Withdrawal Requested, ${user.name}!</p>
    <p class="text">
      Your withdrawal request has been submitted. Processing takes 1-2 business days.
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Amount</span><span class="info-value" style="color:#FF6B35; font-size:22px">Rs ${amount.toLocaleString()}</span></div>
      <div class="info-row"><span class="info-label">Method</span><span class="info-value">${method === 'jazzcash' ? '💜 JazzCash' : '🟢 EasyPaisa'}</span></div>
      <div class="info-row"><span class="info-label">Status</span><span class="badge badge-warning">Pending</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Processing Time</span><span class="info-value">1-2 business days</span></div>
    </div>
    <p class="text" style="font-size:12px; color:#555;">
      If you did not make this request, please contact support immediately.
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">View Transactions →</a>
    </div>
  `),
});

/**
 * New review received — sent to SELLER
 */
exports.sendNewReviewEmail = (seller, buyer, review, gig) => sendEmail({
  to:      seller.email,
  subject: `⭐ New Review — ${gig.title}`,
  html: baseTemplate(`
    <p class="greeting">You got a review, ${seller.name}! ⭐</p>
    <p class="text">
      ${buyer.name} left a review on your gig <strong>${gig.title}</strong>.
    </p>
    <div class="highlight-box">
      <div class="info-row">
        <span class="info-label">Rating</span>
        <span class="info-value">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)} (${review.rating}/5)</span>
      </div>
      <div class="info-row" style="border:none">
        <span class="info-label">Comment</span>
        <span class="info-value">"${review.comment}"</span>
      </div>
    </div>
    <p class="text">
      Your new average rating: <strong style="color:#FFD700">${'⭐'} ${seller.rating?.toFixed(1) || review.rating}/5</strong>
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">View Your Profile →</a>
    </div>
  `),
});

/**
 * Daily login reward claimed
 */
exports.sendRewardClaimedEmail = (user, streak) => sendEmail({
  to:      user.email,
  subject: `🎁 Daily Reward Claimed — Rs 50`,
  html: baseTemplate(`
    <p class="greeting">Reward claimed, ${user.name}! 🎁</p>
    <p class="text">
      You claimed your daily login reward. Keep up the streak for bigger rewards!
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Reward</span><span class="info-value" style="color:#38ef7d">+Rs 50</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Current Streak</span><span class="info-value">🔥 ${streak} days</span></div>
    </div>
    <p class="text">
      Come back tomorrow to continue your streak and earn more rewards!
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">Go to SkillBazar →</a>
    </div>
  `),
});

/**
 * Referral bonus — sent to BOTH referrer and new user
 */
exports.sendReferralBonusEmail = (recipient, bonusAmount, friendName) => sendEmail({
  to:      recipient.email,
  subject: `🤝 Referral Bonus — Rs ${bonusAmount.toLocaleString()} Credited!`,
  html: baseTemplate(`
    <p class="greeting">Referral Bonus Received! 🎉</p>
    <p class="text">
      <strong>${friendName}</strong> joined SkillBazar using your referral code.
      As a thank you, Rs ${bonusAmount.toLocaleString()} has been credited to your wallet!
    </p>
    <div class="highlight-box">
      <div class="info-row"><span class="info-label">Bonus Amount</span><span class="info-value" style="color:#38ef7d; font-size:24px">+Rs ${bonusAmount.toLocaleString()}</span></div>
      <div class="info-row" style="border:none"><span class="info-label">Referred User</span><span class="info-value">${friendName}</span></div>
    </div>
    <p class="text">
      Keep sharing your referral code to earn more bonuses. There is no limit!
    </p>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">View Wallet →</a>
    </div>
  `),
});

/**
 * New message notification (digest — not real-time)
 */
exports.sendNewMessageEmail = (recipient, sender, messageText) => sendEmail({
  to:      recipient.email,
  subject: `💬 New Message from ${sender.name}`,
  html: baseTemplate(`
    <p class="greeting">You have a new message, ${recipient.name}!</p>
    <p class="text">
      <strong>${sender.name}</strong> sent you a message on SkillBazar.
    </p>
    <div class="highlight-box" style="font-style:italic; color:#aaa; font-size:14px;">
      "${messageText.length > 200 ? messageText.slice(0, 200) + '...' : messageText}"
    </div>
    <div class="btn-center">
      <a href="http://localhost:3000" class="btn">Reply Now →</a>
    </div>
    <p class="text" style="font-size:12px; color:#555; text-align:center;">
      Tip: Reply faster on the SkillBazar app to keep your response rate high!
    </p>
  `),
});

exports.sendVerificationEmail = (user, otp) => sendEmail({
  to:      user.email,
  subject: '✅ Verify Your SkillBazar Email',
  html: baseTemplate(`
    <p class="greeting">Verify your email, ${user.name}!</p>
    <p class="text">
      Welcome to SkillBazar. Use the code below to verify your email address and activate your account.
      This code expires in <strong>10 minutes</strong>.
    </p>
    <div class="highlight-box" style="text-align:center;">
      <p style="font-size:11px; color:#555; margin-bottom:8px; text-transform:uppercase; letter-spacing:1px;">Your verification code</p>
      <p style="font-size:42px; font-weight:800; color:#FF6B35; letter-spacing:12px;">${otp}</p>
    </div>
    <p class="text" style="font-size:12px; color:#555;">
      If you did not create this account, please ignore this email.
    </p>
  `),
});

/**
 * Password reset OTP (future use)
 */
exports.sendPasswordResetEmail = (user, otp) => sendEmail({
  to:      user.email,
  subject: '🔐 Password Reset OTP — SkillBazar',
  html: baseTemplate(`
    <p class="greeting">Password Reset Request</p>
    <p class="text">
      You requested a password reset. Use the OTP below to reset your password.
      This OTP expires in <strong>10 minutes</strong>.
    </p>
    <div class="highlight-box" style="text-align:center;">
      <p style="font-size:11px; color:#555; margin-bottom:8px; text-transform:uppercase; letter-spacing:1px;">Your OTP</p>
      <p style="font-size:42px; font-weight:800; color:#FF6B35; letter-spacing:12px;">${otp}</p>
    </div>
    <p class="text" style="font-size:12px; color:#555;">
      If you did not request this, please ignore this email and your account will remain secure.
    </p>
  `),
});
