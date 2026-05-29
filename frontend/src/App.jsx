import { useState, useEffect, useRef } from "react";
import { useAuth } from "./AuthContext";
import AuthScreen from "./AuthScreen";
import {
  getBalance,
  getTransactions,
  getProfile,
  updateProfile,
  requestWithdrawal as apiRequestWithdrawal,
  saveAccount as apiSaveAccount,
  getGigs,
  getTrending,
  getRecommended,
  getMyOrders,
  getNotifications,
  markAllRead as apiMarkAllRead,
  placeOrder,
  releaseEscrow as apiReleaseEscrow,
  cancelOrder as apiCancelOrder,
  raiseDispute as apiRaiseDispute,
} from "./api";

// ─── DATA ───────────────────────────────────────────────────────────────────
const categories = [
  { id: "all", label: "All Skills", icon: "⚡" },
  { id: "design", label: "Design", icon: "🎨" },
  { id: "dev", label: "Development", icon: "💻" },
  { id: "writing", label: "Writing", icon: "✍️" },
  { id: "marketing", label: "Marketing", icon: "📣" },
  { id: "video", label: "Video", icon: "🎬" },
  { id: "music", label: "Music", icon: "🎵" },
];

const categoryIcons = {
  design: "🎨",
  dev: "💻",
  writing: "✍️",
  marketing: "📣",
  video: "🎬",
  music: "🎵",
};

const getSellerName = (gig) => typeof gig.seller === "string" ? gig.seller : gig.seller?.name || gig.seller?.username || "Seller";
const getGigIcon = (gig) => gig.img || categoryIcons[gig.category] || "⚡";

const initialGigs = [
  { id: 1, title: "Professional Logo Design", seller: "ArtMaster", rating: 4.9, reviews: 234, price: 2500, category: "design", img: "🎨", delivery: "3 days", level: "Top Rated", views: 1840, clicks: 320, verified: true, skills: ["Illustrator", "Branding", "Vector"] },
  { id: 2, title: "React Website Development", seller: "CodeNinja", rating: 4.8, reviews: 189, price: 8000, category: "dev", img: "💻", delivery: "7 days", level: "Pro", views: 1200, clicks: 210, verified: true, skills: ["React", "Node.js", "MongoDB"] },
  { id: 3, title: "SEO Blog Writing (1000 words)", seller: "WordSmith", rating: 5.0, reviews: 312, price: 1200, category: "writing", img: "✍️", delivery: "2 days", level: "Top Rated", views: 2100, clicks: 480, verified: false, skills: ["SEO", "Content", "Research"] },
  { id: 4, title: "Social Media Marketing Strategy", seller: "GrowthHack", rating: 4.7, reviews: 98, price: 3500, category: "marketing", img: "📣", delivery: "5 days", level: "Rising", views: 890, clicks: 140, verified: false, skills: ["Instagram", "TikTok", "Analytics"] },
  { id: 5, title: "YouTube Video Editing", seller: "CutPro", rating: 4.9, reviews: 145, price: 4000, category: "video", img: "🎬", delivery: "4 days", level: "Pro", views: 1560, clicks: 290, verified: true, skills: ["Premiere Pro", "After Effects", "Color"] },
  { id: 6, title: "Background Music Composition", seller: "BeatMaker", rating: 4.6, reviews: 67, price: 2000, category: "music", img: "🎵", delivery: "6 days", level: "New", views: 430, clicks: 80, verified: false, skills: ["FL Studio", "Mixing", "Mastering"] },
  { id: 7, title: "UI/UX App Design", seller: "PixelPro", rating: 4.9, reviews: 201, price: 6500, category: "design", img: "🎨", delivery: "5 days", level: "Top Rated", views: 2340, clicks: 520, verified: true, skills: ["Figma", "Prototyping", "User Research"] },
  { id: 8, title: "Python Automation Script", seller: "AutoBot", rating: 4.8, reviews: 156, price: 5000, category: "dev", img: "💻", delivery: "3 days", level: "Pro", views: 1100, clicks: 198, verified: true, skills: ["Python", "Selenium", "APIs"] },
];

const initialMessages = [
  { id: 1, seller: "ArtMaster", img: "🎨", lastMsg: "Sure! I'll send the design by tomorrow.", time: "2m", unread: 2, verified: true, messages: [
    { from: "them", text: "Hello! Your order has been received.", time: "10:00 AM" },
    { from: "me", text: "Thank you! When will it be ready?", time: "10:05 AM" },
    { from: "them", text: "Sure! I'll send the design by tomorrow.", time: "10:07 AM" },
  ]},
  { id: 2, seller: "CodeNinja", img: "💻", lastMsg: "Please send the project requirements.", time: "1h", unread: 0, verified: true, messages: [
    { from: "them", text: "Hello! I'm ready to build your website.", time: "9:00 AM" },
    { from: "me", text: "Alright, what are the requirements?", time: "9:10 AM" },
    { from: "them", text: "Please send the project requirements.", time: "9:15 AM" },
  ]},
];

const levelColors = { "Top Rated": "#FFD700", "Pro": "#00C6FF", "Rising": "#FF6B6B", "New": "#A8E063" };

const weeklyEarnings = [
  { week: "W1", amount: 4200 }, { week: "W2", amount: 7800 }, { week: "W3", amount: 5500 },
  { week: "W4", amount: 12000 }, { week: "W5", amount: 9300 }, { week: "W6", amount: 15600 },
  { week: "W7", amount: 11200 }, { week: "W8", amount: 18400 },
];

const notifications = [
  { id: 1, icon: "🛒", msg: "CodeNinja ne aap ka order accept kar liya!", time: "5m ago", read: false },
  { id: 2, icon: "⭐", msg: "ArtMaster ne aap ko 5 star diya!", time: "1h ago", read: false },
  { id: 3, icon: "💰", msg: "₨3,500 aap ke escrow mein add hue", time: "2h ago", read: true },
  { id: 4, icon: "🎁", msg: "Claim your daily login reward!", time: "8h ago", read: true },
  { id: 5, icon: "🔔", msg: "Naya gig available: Flutter App Development", time: "1d ago", read: true },
];

const transactions = [
  { id: 1, type: "credit", desc: "Logo Design payment received", amount: 2500, date: "May 20", status: "Completed" },
  { id: 2, type: "debit", desc: "Withdrawal to JazzCash", amount: 5000, date: "May 18", status: "Completed" },
  { id: 3, type: "credit", desc: "Website Development payment", amount: 8000, date: "May 15", status: "Escrow" },
  { id: 4, type: "debit", desc: "Platform fee", amount: 800, date: "May 15", status: "Completed" },
  { id: 5, type: "credit", desc: "Blog Writing payment", amount: 1200, date: "May 12", status: "Completed" },
];

// ─── GLOBAL STYLES ───────────────────────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F7FB; }
  ::-webkit-scrollbar { width: 3px; height: 3px; }
  ::-webkit-scrollbar-track { background: #E5E7EB; }
  ::-webkit-scrollbar-thumb { background: #FF6B35; border-radius: 2px; }

  .nav-btn { background: none; border: none; color: #475569; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 13px; padding: 8px 14px; border-radius: 20px; transition: all 0.2s; }
  .nav-btn:hover, .nav-btn.active { color: #FF6B35; background: rgba(255,107,53,0.08); }

  .gig-card { background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 16px; overflow: hidden; cursor: pointer; transition: all 0.3s; }
  .gig-card:hover { border-color: #FF6B35; transform: translateY(-4px); box-shadow: 0 16px 48px rgba(255,107,53,0.18); }

  .cat-btn { border: 1px solid #CBD5E1; background: #F8FAFC; color: #475569; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 12px; padding: 8px 16px; border-radius: 30px; transition: all 0.2s; white-space: nowrap; }
  .cat-btn:hover, .cat-btn.active { border-color: #FF6B35; color: #FF6B35; background: rgba(255,107,53,0.08); }

  .btn-primary { background: linear-gradient(135deg, #FF6B35, #FF3D00); color: white; border: none; padding: 10px 22px; border-radius: 10px; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 13px; font-weight: 600; transition: all 0.2s; }
  .btn-primary:hover { opacity: 0.9; transform: scale(1.02); box-shadow: 0 8px 24px rgba(255,107,53,0.35); }
  .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

  .btn-ghost { background: none; border: 1px solid #CBD5E1; color: #475569; padding: 9px 20px; border-radius: 10px; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 13px; transition: all 0.2s; }
  .btn-ghost:hover { border-color: #FF6B35; color: #FF6B35; }

  .btn-green { background: linear-gradient(135deg, #11998e, #38ef7d); color: white; border: none; padding: 10px 22px; border-radius: 10px; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 13px; font-weight: 600; transition: all 0.2s; }
  .btn-green:hover { opacity: 0.9; transform: scale(1.02); }

  .input-field { background: #F8FAFC; border: 1px solid #CBD5E1; color: #0F172A; font-family: 'Sora', sans-serif; font-size: 13px; padding: 10px 14px; border-radius: 10px; outline: none; width: 100%; transition: border 0.2s; }
  .input-field:focus { border-color: #FF6B35; box-shadow: 0 0 0 3px rgba(255,107,53,0.08); }

  .tab-btn { background: none; border: none; color: #64748B; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 12px; padding: 10px 16px; border-bottom: 2px solid transparent; transition: all 0.2s; white-space: nowrap; }
  .tab-btn.active { color: #FF6B35; border-bottom-color: #FF6B35; }

  .badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 20px; }

  .overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.18); backdrop-filter: blur(10px); z-index: 100; display: flex; align-items: flex-end; justify-content: center; padding: 0; }
  .modal { background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 24px 24px 0 0; padding: 24px; width: 100%; max-width: 520px; max-height: 92vh; overflow-y: auto; }
  .modal-center { position: fixed; inset: 0; background: rgba(15,23,42,0.18); backdrop-filter: blur(10px); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 16px; }
  .modal-box { background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 20px; padding: 24px; width: 100%; max-width: 480px; max-height: 88vh; overflow-y: auto; }

  .toast { position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%); background: #FFFFFF; border: 1px solid #FFB3A1; color: #0F172A; padding: 12px 24px; border-radius: 30px; font-size: 13px; font-weight: 500; z-index: 300; animation: slideUp 0.3s ease; white-space: nowrap; box-shadow: 0 8px 32px rgba(15,23,42,0.12); }
  .toast.error { border-color: #ff4444; }
  .toast.info { border-color: #00C6FF; }
  @keyframes slideUp { from { opacity:0; transform: translateX(-50%) translateY(20px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }

  .star { color: #FFD700; }
  .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(255,255,255,0.95); border-top: 1px solid #E5E7EB; display: flex; justify-content: space-around; padding: 10px 0 18px; z-index: 50; backdrop-filter: blur(20px); }
  .search-bar { background: #F8FAFC; border: 1px solid #E5E7EB; border-radius: 14px; display: flex; align-items: center; padding: 0 14px; gap: 10px; }
  .search-bar input { background: none; border: none; color: #0F172A; font-family: 'Sora', sans-serif; font-size: 13px; outline: none; flex: 1; padding: 12px 0; }
  .earn-card { background: linear-gradient(135deg, #FF6B35 0%, #FF3D00 50%, #F3B8A0 100%); border-radius: 18px; padding: 20px; }
  .stat-card { background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 14px; padding: 16px; text-align: center; }
  .chat-bubble-me { background: linear-gradient(135deg, #FF6B35, #FF3D00); color: white; border-radius: 18px 18px 4px 18px; padding: 10px 14px; max-width: 75%; font-size: 13px; margin-left: auto; }
  .chat-bubble-them { background: #F8FAFC; color: #0F172A; border-radius: 18px 18px 18px 4px; padding: 10px 14px; max-width: 75%; font-size: 13px; }
  .progress-bar { background: #E2E8F0; border-radius: 999px; height: 8px; overflow: hidden; }
  .progress-fill { background: linear-gradient(90deg, #FF6B35, #FF3D00); border-radius: 999px; height: 100%; transition: width 0.6s ease; }
  .chart-bar { background: linear-gradient(180deg, #FF6B35, #FF3D00cc); border-radius: 6px 6px 0 0; transition: all 0.3s; cursor: pointer; position: relative; }
  .chart-bar:hover { filter: brightness(1.2); }
  .switch { position: relative; display: inline-block; width: 46px; height: 26px; }
  .switch input { opacity: 0; width: 0; height: 0; }
  .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background: #CBD5E1; border-radius: 999px; transition: 0.3s; }
  .slider:before { position: absolute; content: ""; height: 20px; width: 20px; left: 3px; bottom: 3px; background: white; border-radius: 50%; transition: 0.3s; }
  input:checked + .slider { background: #FF6B35; }
  input:checked + .slider:before { transform: translateX(20px); }
  .verify-badge { background: linear-gradient(135deg, #00C6FF, #0072FF); border-radius: 50%; width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center; font-size: 9px; margin-left: 4px; }
  .trend-badge { background: rgba(255,107,53,0.12); color: #FF6B35; border: 1px solid rgba(255,107,53,0.3); font-size: 10px; padding: 2px 8px; border-radius: 20px; font-weight: 600; }
  .noti-dot { position: absolute; top: 2px; right: 2px; width: 8px; height: 8px; background: #FF6B35; border-radius: 50%; border: 1px solid #F4F7FB; }
  .msg-dot { width: 8px; height: 8px; background: #FF6B35; border-radius: 50%; flex-shrink: 0; }
  .filter-chip { border: 1px solid #E5E7EB; background: #F8FAFC; color: #64748B; cursor: pointer; font-family: 'Sora', sans-serif; font-size: 11px; padding: 6px 12px; border-radius: 20px; transition: all 0.2s; white-space: nowrap; }
  .filter-chip.active { border-color: #FF6B35; color: #FF6B35; background: rgba(255,107,53,0.08); }
  .escrow-badge { background: rgba(0,198,255,0.12); color: #00C6FF; border: 1px solid rgba(0,198,255,0.25); font-size: 10px; padding: 2px 8px; border-radius: 20px; font-weight: 600; }
  .section-header { font-size: 16px; font-weight: 800; margin-bottom: 14px; display: flex; align-items: center; gap: 8px; color:#0F172A; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
  .pulse { animation: pulse 2s infinite; }
  @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
`;

// ─── HELPER COMPONENTS ────────────────────────────────────────────────────────
function Stars({ rating, size = 12 }) {
  return (
    <span style={{ fontSize: size, color: "#FFD700" }}>
      {"★".repeat(Math.floor(rating))}{"☆".repeat(5 - Math.floor(rating))}
    </span>
  );
}

function ProfileCompletionMeter({ pct }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: "#64748B" }}>Profile Completion</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#FF6B35" }}>{pct}%</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {pct < 100 && <p style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>Complete your profile to get more orders! 🚀</p>}
    </div>
  );
}

function VerifiedBadge() {
  return <span className="verify-badge" title="Verified Seller">✓</span>;
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const { user, loading: authLoading, logout } = useAuth();

  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0A0A0D', color: '#F0EDE8' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
          <p style={{ fontSize: 18 }}>Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  // Navigation
  const [page, setPage] = useState("home");
  const [prevPage, setPrevPage] = useState("home");

  // Core state
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [savedGigs, setSavedGigs] = useState([]);
  const [selectedGig, setSelectedGig] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [orders, setOrders] = useState([]);
  const [myGigs, setMyGigs] = useState([]);
  const [gigs, setGigs] = useState(initialGigs);
  const [trendingGigs, setTrendingGigs] = useState(initialGigs.slice(0, 4));
  const [recommendedGigs, setRecommendedGigs] = useState(initialGigs.slice(0, 4));

  // Profile / Mode
  const [isSeller, setIsSeller] = useState(true);
  const [profileTab, setProfileTab] = useState("gigs");
  const [profileCompletion, setProfileCompletion] = useState(72);
  const [userProfile, setUserProfile] = useState({ name: "Your Name", bio: "Add a short bio about your services.", role: "seller" });
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({ name: "", bio: "", role: "seller" });
  const [skillTags, setSkillTags] = useState(["React", "UI Design", "SEO"]);
  const [newSkill, setNewSkill] = useState("");
  const [showAddGig, setShowAddGig] = useState(false);
  const [newGig, setNewGig] = useState({ title: "", category: "design", price: "", delivery: "", description: "" });

  // Communication
  const [chatList, setChatList] = useState(initialMessages);
  const [activeChatId, setActiveChatId] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef(null);

  // Notifications
  const [notifs, setNotifs] = useState(notifications);
  const [showNotifs, setShowNotifs] = useState(false);
  const unreadNotifs = notifs.filter(n => !n.read).length;

  // Payments
  const [paymentTab, setPaymentTab] = useState("jazzcash");
  const [paymentCountry, setPaymentCountry] = useState("india");
  const [paymentDetails, setPaymentDetails] = useState({ jazzcash: "", easypaisa: "", paypal: "", bank: "" });
  const [transactionHistory, setTransactionHistory] = useState([]);
  const [withdrawAmt, setWithdrawAmt] = useState("");
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [escrowBalance, setEscrowBalance] = useState(0);

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState([0, 20000]);
  const [filterDelivery, setFilterDelivery] = useState("all");
  const [filterRating, setFilterRating] = useState("all");

  // Reviews
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Disputes
  const [showDispute, setShowDispute] = useState(false);
  const [disputeOrder, setDisputeOrder] = useState(null);
  const [disputeReason, setDisputeReason] = useState("");

  // Cancel order
  const [showCancel, setShowCancel] = useState(false);
  const [cancelOrder, setCancelOrder] = useState(null);

  // Engagement
  const [showReferral, setShowReferral] = useState(false);
  const [loginStreak, setLoginStreak] = useState(3);
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (user) {
      setUserProfile((prev) => ({
        ...prev,
        name: user.name || prev.name,
        role: user.role || prev.role,
      }));
    }
  }, [user]);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    const loadAppData = async () => {
      try {
        const gigsRes = await getGigs();
        if (gigsRes.data?.success) setGigs(gigsRes.data.gigs || initialGigs);
      } catch (err) {}

      try {
        const trendingRes = await getTrending();
        if (trendingRes.data?.success) setTrendingGigs(trendingRes.data.gigs.slice(0, 4));
      } catch (err) {}

      try {
        const recommendedRes = await getRecommended();
        if (recommendedRes.data?.success) setRecommendedGigs(recommendedRes.data.gigs.slice(0, 4));
      } catch (err) {}

      try {
        const ordersRes = await getMyOrders();
        if (ordersRes.data?.success) setOrders(ordersRes.data.orders || []);
      } catch (err) {}

      try {
        const notifRes = await getNotifications();
        if (notifRes.data?.success) setNotifs(notifRes.data.notifications || notifications);
      } catch (err) {}

      try {
        const balanceRes = await getBalance();
        if (balanceRes.data?.success) {
          setWalletBalance(balanceRes.data.walletBalance);
          setEscrowBalance(balanceRes.data.escrowBalance);
        }
      } catch (err) {}

      try {
        const txRes = await getTransactions();
        if (txRes.data?.success) setTransactionHistory(txRes.data.transactions);
      } catch (err) {}

      try {
        const profileRes = await getProfile();
        if (profileRes.data?.success) {
          const user = profileRes.data.user;
          setUserProfile({
            name: user.name || "Your Name",
            bio: user.bio || "Add a short bio about your services.",
            role: user.role || "seller",
          });
          setIsSeller(user.role !== "buyer");
          setEditProfileForm({
            name: user.name || "",
            bio: user.bio || "",
            role: user.role || "seller",
          });
          setProfileCompletion(user.profileCompletion || 72);
          setSkillTags(user.skills?.length ? user.skills : ["React", "UI Design", "SEO"]);
          setPaymentDetails({
            jazzcash: user.jazzcashNumber || "",
            easypaisa: user.easypaisaNumber || "",
            paypal: user.paypalEmail || "",
            bank: user.bankAccountNumber || "",
          });
        }
      } catch (err) {}
    };

    loadAppData();
  }, []);

  const navigate = (pg) => { setPrevPage(page); setPage(pg); };

  // ── Filtered gigs ──
  const allGigs = [...gigs, ...myGigs];
  const filteredGigs = allGigs.filter(g => {
    const seller = typeof g.seller === "string" ? g.seller : g.seller?.name || g.seller?.username || "";
    const priceValue = typeof g.price === "number" ? g.price : parseFloat(g.price) || 0;
    const deliveryDays = parseInt(g.delivery) || 0;
    const matchCat = activeCategory === "all" || g.category === activeCategory;
    const matchSearch = g.title.toLowerCase().includes(search.toLowerCase()) || seller.toLowerCase().includes(search.toLowerCase());
    const matchPrice = priceValue >= priceRange[0] && priceValue <= priceRange[1];
    const matchDel = filterDelivery === "all" || (filterDelivery === "2" && deliveryDays <= 2) || (filterDelivery === "5" && deliveryDays <= 5) || (filterDelivery === "7" && deliveryDays <= 7);
    const matchRating = filterRating === "all" || (g.rating || 0) >= parseFloat(filterRating);
    return matchCat && matchSearch && matchPrice && matchDel && matchRating;
  });

  const displayedTrending = trendingGigs.length ? trendingGigs : [...allGigs].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4);
  const displayedRecommended = recommendedGigs.length ? recommendedGigs : [...allGigs].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);

  // ── Cart ──
  const addToCart = (gig) => {
    const gigId = gig._id || gig.id;
    if (cart.find(c => (c._id || c.id) === gigId)) {
      showToast("Already in your cart! 🛒", "info");
      return;
    }
    setCart([...cart, gig]);
    showToast("Added to cart! 🛒");
  };

  const toggleSave = (gig) => {
    const gigId = gig._id || gig.id;
    if (savedGigs.find(s => (s._id || s.id) === gigId)) {
      setSavedGigs(savedGigs.filter(s => (s._id || s.id) !== gigId));
      showToast("Saved se remove ho gaya");
    } else {
      setSavedGigs([...savedGigs, gig]);
      showToast("Saved! ❤️");
    }
  };

  const checkout = async () => {
    if (!cart.length) {
      showToast("Your cart is empty.", "info");
      return;
    }
    try {
      const placedOrders = [];
      for (const gig of cart) {
        const gigId = gig._id || gig.id;
        if (!gigId) throw new Error("Cannot place order for this gig.");

        const res = await placeOrder({
          gigId,
          requirements: gig.requirements || `Order for ${gig.title}`,
          promoCode: promoApplied ? promoCode.trim() : undefined,
        });

        if (res.data?.success && res.data.order) {
          placedOrders.push(res.data.order);
        } else {
          throw new Error(res.data?.message || "Order placement failed.");
        }
      }

      setOrders([...orders, ...placedOrders]);
      setCart([]);
      setShowCart(false);
      setPromoApplied(false);
      setPromoCode("");
      showToast("Order placed! Funds are held in escrow 🔒");
      navigate("orders");

      try {
        const balanceRes = await getBalance();
        if (balanceRes.data?.success) {
          setWalletBalance(balanceRes.data.walletBalance);
          setEscrowBalance(balanceRes.data.escrowBalance);
        }
      } catch (err) {}
    } catch (err) {
      showToast(err.response?.data?.message || err.message || "Failed to place order.", "error");
    }
  };

  const releaseEscrow = async (order) => {
    const orderId = order._id || order.orderId;
    try {
      const res = await apiReleaseEscrow(orderId);
      if (res.data?.success) {
        setOrders(orders.map(o => ((o._id || o.orderId) === orderId ? { ...o, status: "Completed", escrow: false } : o)));
        try {
          const balanceRes = await getBalance();
          if (balanceRes.data?.success) {
            setWalletBalance(balanceRes.data.walletBalance);
            setEscrowBalance(balanceRes.data.escrowBalance);
          }
        } catch (err) {}
        showToast(res.data.message || "Payment released! ✅");
      } else {
        throw new Error(res.data?.message || "Unable to release escrow.");
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message || "Unable to release escrow.", "error");
    }
  };

  const publishGig = () => {
    if (!newGig.title || !newGig.price) { showToast("Please fill in all required fields!", "error"); return; }
    const gig = { ...newGig, id: Date.now(), seller: "You", rating: 0, reviews: 0, price: parseInt(newGig.price), img: categories.find(c => c.id === newGig.category)?.icon || "⚡", level: "New", views: 0, clicks: 0, verified: false, skills: [] };
    setMyGigs([...myGigs, gig]);
    setNewGig({ title: "", category: "design", price: "", delivery: "", description: "" });
    setShowAddGig(false);
    setProfileCompletion(Math.min(100, profileCompletion + 5));
    showToast("Gig published successfully! 🚀");
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await apiMarkAllRead();
      if (res.data?.success) {
        setNotifs(notifs.map(n => ({ ...n, read: true })));
        showToast("All notifications marked read.");
      }
    } catch (err) {
      setNotifs(notifs.map(n => ({ ...n, read: true })));
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelOrder) return;
    const orderId = cancelOrder._id || cancelOrder.orderId;
    try {
      const res = await apiCancelOrder(orderId, "Cancelled by buyer");
      if (res.data?.success) {
        setOrders(orders.map(o => ((o._id || o.orderId) === orderId ? { ...o, status: "Cancelled", escrowHeld: false } : o)));
        try {
          const balanceRes = await getBalance();
          if (balanceRes.data?.success) {
            setWalletBalance(balanceRes.data.walletBalance);
            setEscrowBalance(balanceRes.data.escrowBalance);
          }
        } catch (err) {}
        showToast(res.data.message || "Order cancelled. Refund in 2-3 business days.", "info");
      } else {
        throw new Error(res.data?.message || "Unable to cancel order.");
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message || "Unable to cancel order.", "error");
    }
  };

  const handleRaiseDispute = async () => {
    if (!disputeOrder) return;
    const orderId = disputeOrder._id || disputeOrder.orderId;
    try {
      const res = await apiRaiseDispute(orderId, disputeReason || "Issue with order delivery");
      if (res.data?.success) {
        setOrders(orders.map(o => ((o._id || o.orderId) === orderId ? { ...o, status: "Disputed", disputeReason: disputeReason || "Issue with order delivery" } : o)));
        showToast(res.data.message || "Dispute filed! Our team will review it. 🛡️", "info");
      } else {
        throw new Error(res.data?.message || "Unable to file dispute.");
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message || "Unable to file dispute.", "error");
    }
  };

  // ── Chat ──
  const paymentOptions = {
    india: [
      { id: 'jazzcash', label: '💜 JazzCash', placeholder: 'Your JazzCash account number' },
      { id: 'easypaisa', label: '🟢 EasyPaisa', placeholder: 'Your EasyPaisa account number' },
    ],
    usa: [
      { id: 'paypal', label: '💙 PayPal', placeholder: 'Your PayPal email' },
      { id: 'bank', label: '🏦 Bank Transfer', placeholder: 'Your bank account number' },
    ],
  };
  const currentPaymentMethods = paymentOptions[paymentCountry];
  const currentMethod = currentPaymentMethods.find(m => m.id === paymentTab) || currentPaymentMethods[0];

  const activeChat = chatList.find(c => c.id === activeChatId);
  const sendMessage = () => {
    if (!chatInput.trim()) return;
    setChatList(chatList.map(c => c.id === activeChatId ? {
      ...c,
      messages: [...c.messages, { from: "me", text: chatInput, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }],
      lastMsg: chatInput, time: "now"
    } : c));
    setChatInput("");
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  // ── Notifications ──

  // ── Withdrawal ──
  const savePaymentAccount = async () => {
    const method = currentMethod.id;
    const value = (paymentDetails[method] || "").trim();
    if (!value) {
      showToast(`Enter your ${currentMethod.label} details first.`, "error");
      return;
    }

    const payload = {};
    if (method === 'jazzcash') payload.jazzcashNumber = value;
    if (method === 'easypaisa') payload.easypaisaNumber = value;
    if (method === 'paypal') payload.paypalEmail = value;
    if (method === 'bank') payload.bankAccountNumber = value;

    try {
      const res = await apiSaveAccount(payload);
      if (res.data?.success) showToast(res.data.message);
      else showToast(res.data?.message || 'Unable to save payment details.', 'error');
    } catch (err) {
      showToast(err.response?.data?.message || err.message, 'error');
    }
  };

  const saveProfilePaymentAccounts = async () => {
    try {
      const res = await updateProfile({
        jazzcashNumber: paymentDetails.jazzcash,
        easypaisaNumber: paymentDetails.easypaisa,
        paypalEmail: paymentDetails.paypal,
        bankAccountNumber: paymentDetails.bank,
      });
      if (res.data?.success) {
        showToast(res.data.message || 'Payment accounts saved successfully.');
      } else {
        showToast(res.data?.message || 'Unable to save payment accounts.', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message, 'error');
    }
  };

  const saveProfileInfo = async () => {
    try {
      const res = await updateProfile({
        name: editProfileForm.name,
        bio: editProfileForm.bio,
        role: editProfileForm.role,
        skills: JSON.stringify(skillTags),
        jazzcashNumber: paymentDetails.jazzcash,
        easypaisaNumber: paymentDetails.easypaisa,
        paypalEmail: paymentDetails.paypal,
        bankAccountNumber: paymentDetails.bank,
      });
      if (res.data?.success) {
        setUserProfile({ name: editProfileForm.name, bio: editProfileForm.bio, role: editProfileForm.role });
        setIsSeller(editProfileForm.role !== 'buyer');
        setShowEditProfile(false);
        setProfileCompletion(res.data.user?.profileCompletion || profileCompletion);
        showToast('Profile updated successfully.');
      } else {
        showToast(res.data?.message || 'Unable to update profile.', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message, 'error');
    }
  };

  const requestWithdrawal = async () => {
    const amt = parseInt(withdrawAmt);
    if (!amt || amt < 500) { showToast("Minimum withdrawal amount is Rs 500!", "error"); return; }
    if (amt > walletBalance) { showToast("Insufficient balance!", "error"); return; }

    const method = currentMethod.id;
    const accountValue = (paymentDetails[method] || "").trim();
    if (!accountValue) {
      showToast(`Please add your ${currentMethod.label} details before withdrawing.`, "error");
      return;
    }

    try {
      const accountPayload = {};
      if (method === 'jazzcash') accountPayload.jazzcashNumber = accountValue;
      if (method === 'easypaisa') accountPayload.easypaisaNumber = accountValue;
      if (method === 'paypal') accountPayload.paypalEmail = accountValue;
      if (method === 'bank') accountPayload.bankAccountNumber = accountValue;
      await apiSaveAccount(accountPayload);
      const res = await apiRequestWithdrawal({ amount: amt, method });
      if (res.data?.success) {
        setWalletBalance(res.data.walletBalance ?? Math.max(0, walletBalance - amt));
        setShowWithdraw(false);
        setWithdrawAmt("");
        showToast(res.data.message);
      } else {
        showToast(res.data?.message || 'Withdrawal failed.', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message, 'error');
    }
  };

  // ── Promo code ──
  const applyPromo = () => {
    if (promoCode.toUpperCase() === "SKILL10") { setPromoApplied(true); showToast("10% discount applied! 🎁"); }
    else showToast("Invalid promo code!", "error");
  };

  // ── Daily reward ──
  const claimReward = () => {
    if (rewardClaimed) { showToast("You've already claimed today's reward!", "info"); return; }
    setRewardClaimed(true);
    setWalletBalance(b => b + 50);
    showToast("Rs 50 reward claimed! 🎁");
  };

  const totalEarnings = myGigs.length * 1500 + orders.filter(o => o.seller === "You").length * 2000;

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div style={{ fontFamily: "'Sora', sans-serif", background: "#F4F7FB", minHeight: "100vh", color: "#1F2937", position: "relative", maxWidth: 480, margin: "0 auto" }}>
      <style>{STYLES}</style>

      {/* Toast */}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      {/* ── HEADER ── */}
      <div style={{ position: "sticky", top: 0, background: "rgba(255,255,255,0.95)", backdropFilter: "blur(16px)", borderBottom: "1px solid #E5E7EB", padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 34, height: 34, background: "linear-gradient(135deg,#FF6B35,#FF3D00)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>⚡</div>
          <div>
            <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: "-0.5px" }}>SkillBazar</span>
            <span style={{ marginLeft: 6, fontSize: 10, background: "rgba(255,107,53,0.12)", color: "#FF6B35", padding: "1px 7px", borderRadius: 20, fontWeight: 600 }}>
              {isSeller ? "Seller" : "Buyer"}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {/* Chat */}
          <button className="nav-btn" style={{ position: "relative", fontSize: 18 }} onClick={() => navigate("chat")}>
            💬
            {chatList.some(c => c.unread > 0) && <span className="noti-dot" />}
          </button>
          {/* Notifications */}
          <button className="nav-btn" style={{ position: "relative", fontSize: 18 }} onClick={() => setShowNotifs(true)}>
            🔔
            {unreadNotifs > 0 && <span className="noti-dot" />}
          </button>
          {/* Cart */}
          <button className="nav-btn" style={{ position: "relative", fontSize: 18 }} onClick={() => setShowCart(true)}>
            🛒
            {cart.length > 0 && <span style={{ position: "absolute", top: 2, right: 2, background: "#FF6B35", borderRadius: "50%", width: 15, height: 15, fontSize: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700 }}>{cart.length}</span>}
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ paddingBottom: 88 }}>

        {/* ════════════════ HOME PAGE ════════════════ */}
        {page === "home" && (
          <div>
            {/* Hero */}
            <div style={{ padding: "24px 18px 0", background: "linear-gradient(180deg, rgba(255,107,53,0.08) 0%, rgba(255,255,255,0.96) 100%)" }}>
              <div style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#FF6B35", background: "rgba(255,107,53,0.1)", padding: "5px 12px", borderRadius: 999 }}>🔥 Fiverr-style marketplace</span>
              </div>
              <h1 style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.1, marginBottom: 12 }}>
                {isSeller ? "Sell your services to global clients," : "Hire top freelancers for your project,"}<br />
                <span style={{ color: "#FF6B35" }}>{isSeller ? "and scale your earnings." : "and get work done fast."}</span>
              </h1>
              <p style={{ color: "#475569", fontSize: 14, marginBottom: 18, maxWidth: 560 }}>Browse curated gigs, compare seller ratings, and start your project with secure payment protection and fast delivery.</p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
                <button className="btn-primary" onClick={() => { setIsSeller(false); navigate("home"); }}>Hire Talent</button>
                <button className="btn-ghost" onClick={() => { setIsSeller(true); navigate("home"); }}>Become Seller</button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginBottom: 18 }}>
                {[
                  { title: "Secure payments", desc: "Escrow-protected orders", icon: "🔒" },
                  { title: "Verified talent", desc: "Trusted seller reviews", icon: "⭐" },
                  { title: "Fast delivery", desc: "Quick project turnaround", icon: "⚡" },
                ].map(card => (
                  <div key={card.title} style={{ background: "#FFFFFF", borderRadius: 18, border: "1px solid #E5E7EB", padding: 14, display: "flex", gap: 10, alignItems: "center" }}>
                    <div style={{ width: 34, height: 34, borderRadius: 12, background: "rgba(255,107,53,0.08)", display: "grid", placeItems: "center", fontSize: 18 }}>{card.icon}</div>
                    <div>
                      <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>{card.title}</p>
                      <p style={{ fontSize: 11, color: "#64748B" }}>{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                {[
                  { value: "10K+", label: "Sellers" },
                  { value: "4.9★", label: "Average Rating" },
                  { value: "100%", label: "Payment Protection" },
                ].map(stat => (
                  <div key={stat.label} style={{ flex: 1, background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 20, padding: 16, textAlign: "center" }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#FF6B35" }}>{stat.value}</div>
                    <div style={{ fontSize: 11, color: "#64748B" }}>{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Search + Filter */}
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <div className="search-bar" style={{ flex: 1 }}>
                  <span style={{ color: "#475569" }}>🔍</span>
                  <input placeholder="Search skills, services..." value={search} onChange={e => setSearch(e.target.value)} />
                  {search && <button style={{ background: "none", border: "none", color: "#FF6B35", cursor: "pointer" }} onClick={() => setSearch("")}>✕</button>}
                </div>
                <button onClick={() => setShowFilters(true)} style={{ background: showFilters ? "rgba(255,107,53,0.15)" : "#FFFFFF", border: `1px solid ${showFilters ? "#FF6B35" : "#CBD5E1"}`, borderRadius: 12, padding: "0 14px", cursor: "pointer", color: showFilters ? "#FF6B35" : "#64748B", fontSize: 18 }}>⚙️</button>
              </div>
            </div>

            {/* Categories */}
            <div style={{ margin: "0 18px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Popular Categories</div>
              <div style={{ fontSize: 12, color: "#64748B" }}>{filteredGigs.length} services available</div>
            </div>
            <div style={{ overflowX: "auto", padding: "0 18px 14px", display: "flex", gap: 8 }}>
              {categories.map(c => (
                <button key={c.id} className={`cat-btn ${activeCategory === c.id ? "active" : ""}`} onClick={() => setActiveCategory(c.id)}>
                  {c.icon} {c.label}
                </button>
              ))}
            </div>

            {/* Stats Bar */}
            <div style={{ margin: "0 18px 18px", background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 14, padding: "14px 20px", display: "flex", justifyContent: "space-between" }}>
              {[["10K+", "Freelancers"], ["50K+", "Projects"], ["4.9★", "Avg Rating"]].map(([val, label]) => (
                <div key={label} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#FF6B35" }}>{val}</div>
                  <div style={{ fontSize: 11, color: "#475569" }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Daily Reward Banner */}
            {!rewardClaimed && (
              <div onClick={claimReward} style={{ margin: "0 18px 18px", background: "linear-gradient(135deg, #11998e22, #38ef7d22)", border: "1px solid #38ef7d44", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 24 }}>🎁</span>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: "#38ef7d" }}>Daily Login Reward!</p>
                    <p style={{ fontSize: 11, color: "#666" }}>Streak: {loginStreak} days 🔥 · Claim Rs 50</p>
                  </div>
                </div>
                <button className="btn-green" style={{ padding: "6px 14px", fontSize: 12 }}>Claim</button>
              </div>
            )}

            {/* Trending Section */}
            <div style={{ padding: "0 18px", marginBottom: 20 }}>
              <div className="section-header">🔥 Trending Gigs</div>
              <div style={{ overflowX: "auto", display: "flex", gap: 12, paddingBottom: 4 }}>
                {displayedTrending.map(gig => (
                  <div key={gig._id || gig.id} onClick={() => { setSelectedGig(gig); navigate("gigDetail"); }} style={{ minWidth: 150, background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 14, overflow: "hidden", cursor: "pointer", flexShrink: 0 }}>
                    <div style={{ height: 70, background: "rgba(255,107,53,0.08)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>{getGigIcon(gig)}</div>
                    <div style={{ padding: "10px" }}>
                      <span className="trend-badge">🔥 Trending</span>
                      <p style={{ fontSize: 11, fontWeight: 600, marginTop: 6, marginBottom: 4, lineHeight: 1.3 }}>{gig.title}</p>
                      <p style={{ fontSize: 13, fontWeight: 800, color: "#FF6B35" }}>₨{gig.price.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended (AI-based label) */}
            <div style={{ padding: "0 18px", marginBottom: 20 }}>
              <div className="section-header">✨ AI Recommended</div>
              <div style={{ overflowX: "auto", display: "flex", gap: 12, paddingBottom: 4 }}>
                {displayedRecommended.map(gig => (
                  <div key={gig._id || gig.id} onClick={() => { setSelectedGig(gig); navigate("gigDetail"); }} style={{ minWidth: 150, background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 14, overflow: "hidden", cursor: "pointer", flexShrink: 0 }}>
                    <div style={{ height: 70, background: "rgba(0,198,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>{getGigIcon(gig)}</div>
                    <div style={{ padding: "10px" }}>
                      <span style={{ fontSize: 10, background: "rgba(0,198,255,0.1)", color: "#00C6FF", padding: "2px 7px", borderRadius: 20, fontWeight: 600 }}>⭐ Top Pick</span>
                      <p style={{ fontSize: 11, fontWeight: 600, marginTop: 6, marginBottom: 4, lineHeight: 1.3 }}>{gig.title}</p>
                      <p style={{ fontSize: 13, fontWeight: 800, color: "#FF6B35" }}>₨{gig.price.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* All Gigs Grid */}
            <div style={{ padding: "0 18px" }}>
              <div className="section-header">
                All Gigs
                <span style={{ fontSize: 12, color: "#475569", fontWeight: 400 }}>({filteredGigs.length})</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {filteredGigs.length === 0 ? (
                  <div style={{ gridColumn: "1/-1", textAlign: "center", padding: 40, color: "#475569" }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                    <p>No gigs found.</p>
                  </div>
                ) : filteredGigs.map(gig => (
                  <div key={gig._id || gig.id} className="gig-card" onClick={() => { setSelectedGig(gig); navigate("gigDetail"); }}>
                    <div style={{ height: 86, background: "rgba(255,107,53,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, position: "relative" }}>
                      {getGigIcon(gig)}
                      {gig.verified && <span style={{ position: "absolute", top: 6, right: 6 }}><VerifiedBadge /></span>}
                    </div>
                    <div style={{ padding: "10px" }}>
                      <div style={{ marginBottom: 5 }}>
                        <span className="badge" style={{ background: levelColors[gig.level] + "22", color: levelColors[gig.level] }}>{gig.level}</span>
                      </div>
                      <p style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.4, marginBottom: 5, color: "#1F2937" }}>{gig.title}</p>
                      <div style={{ display: "flex", alignItems: "center", gap: 3, marginBottom: 6 }}>
                        <span className="star" style={{ fontSize: 10 }}>★</span>
                        <span style={{ fontSize: 11, fontWeight: 600 }}>{gig.rating || "New"}</span>
                        {gig.reviews > 0 && <span style={{ fontSize: 10, color: "#475569" }}>({gig.reviews})</span>}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: "#FF6B35" }}>₨{gig.price.toLocaleString()}</span>
                        <button onClick={e => { e.stopPropagation(); toggleSave(gig); }} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 15 }}>
                          {savedGigs.find(s => (s._id || s.id) === (gig._id || gig.id)) ? "❤️" : "🤍"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Referral Banner */}
            <div onClick={() => setShowReferral(true)} style={{ margin: "20px 18px 0", background: "linear-gradient(135deg, #1a1a2e, #16213e)", border: "1px solid #2a2a4a", borderRadius: 16, padding: "16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ fontSize: 32 }}>🤝</div>
              <div>
                <p style={{ fontWeight: 700, fontSize: 14 }}>Invite a Friend!</p>
                <p style={{ fontSize: 12, color: "#64748B" }}>Both of you get Rs 500 — Refer now!</p>
              </div>
              <span style={{ marginLeft: "auto", color: "#FF6B35" }}>›</span>
            </div>
          </div>
        )}

        {/* ════════════════ GIG DETAIL ════════════════ */}
        {page === "gigDetail" && selectedGig && (
          <div style={{ padding: "0 18px 18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0" }}>
              <button className="btn-ghost" style={{ padding: "7px 14px" }} onClick={() => navigate(prevPage || "home")}>← Back</button>
              <div>
                <p style={{ fontSize: 12, color: "#64748B" }}>Gig details</p>
                <h2 style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>Order with confidence</h2>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 18 }}>
              <div>
                <div style={{ borderRadius: 24, overflow: "hidden", background: "rgba(255,107,53,0.08)", height: 200, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72, position: "relative" }}>
                  {selectedGig.img}
                  {selectedGig.verified && (
                    <div style={{ position: "absolute", bottom: 16, right: 16, background: "linear-gradient(135deg,#00C6FF,#0072FF)", borderRadius: 24, padding: "5px 12px", fontSize: 12, fontWeight: 700, color: "white" }}>Verified Seller</div>
                  )}
                </div>

                <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 20, padding: 20, marginTop: 18 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                    <span className="badge" style={{ background: levelColors[selectedGig.level] + "22", color: levelColors[selectedGig.level] }}>{selectedGig.level}</span>
                    {selectedGig.views > 1000 && <span className="trend-badge">🔥 Trending</span>}
                  </div>
                  <h2 style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.2, marginBottom: 14 }}>{selectedGig.title}</h2>
                  <p style={{ fontSize: 13, color: "#475569", marginBottom: 18 }}>Professional service delivered with quality and speed. This gig includes all the core requirements for a successful project.</p>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 10, marginBottom: 18 }}>
                    {["Delivery", "Revisions", "Price", "Rating"].map((label, idx) => {
                      const value = label === "Delivery" ? selectedGig.delivery : label === "Revisions" ? "3" : label === "Price" ? `₨${selectedGig.price.toLocaleString()}` : `${selectedGig.rating} ★`;
                      return (
                        <div key={label} style={{ background: "#F4F7FB", borderRadius: 14, padding: 12 }}>
                          <p style={{ fontSize: 11, color: "#64748B", marginBottom: 4 }}>{label}</p>
                          <p style={{ fontSize: 13, fontWeight: 700 }}>{value}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>What you'll get</p>
                    <ul style={{ paddingLeft: 18, color: "#475569", fontSize: 13, lineHeight: 1.7 }}>
                      <li>Clear requirements and fast communication</li>
                      <li>High-quality delivery with revision support</li>
                      <li>Secure checkout and escrow protection</li>
                    </ul>
                  </div>

                  {selectedGig.skills?.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                      <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Skills used</p>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {selectedGig.skills.map(s => (
                          <span key={s} style={{ fontSize: 11, background: "rgba(255,107,53,0.08)", color: "#FF6B35", border: "1px solid rgba(255,107,53,0.2)", padding: "6px 12px", borderRadius: 20 }}>{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ background: "#F8FAFC", borderRadius: 18, padding: 18 }}>
                    <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>About this gig</p>
                    <p style={{ fontSize: 13, color: "#64748B", lineHeight: 1.7 }}>
                      {selectedGig.title} from {getSellerName(selectedGig)} includes fast delivery, communication in English, and a polished final result that fits your business goals.
                    </p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 20, padding: 16 }}>
                    <p style={{ fontSize: 13, color: "#64748B", marginBottom: 10 }}>Seller Level</p>
                    <p style={{ fontSize: 14, fontWeight: 700 }}>{selectedGig.level}</p>
                  </div>
                  <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 20, padding: 16 }}>
                    <p style={{ fontSize: 13, color: "#64748B", marginBottom: 10 }}>Seller Rating</p>
                    <p style={{ fontSize: 14, fontWeight: 700 }}>{selectedGig.rating} ★</p>
                  </div>
                </div>

                <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 20, padding: 16, marginTop: 18 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>About the seller</p>
                  <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>Experienced freelancer with strong client feedback and fast delivery. This seller is ready to start your order immediately.</p>
                </div>
              </div>

              <div style={{ position: "sticky", top: 18, alignSelf: "start" }}>
                <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 24, padding: 22, boxShadow: "0 18px 48px rgba(255,107,53,0.08)" }}>
                  <div style={{ marginBottom: 18 }}>
                    <p style={{ fontSize: 12, color: "#64748B", marginBottom: 6 }}>Starting at</p>
                    <p style={{ fontSize: 34, fontWeight: 900, color: "#FF6B35" }}>₨{selectedGig.price.toLocaleString()}</p>
                  </div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
                    <div style={{ background: "#F4F7FB", borderRadius: 16, padding: "10px 12px", minWidth: 110 }}>
                      <p style={{ fontSize: 11, color: "#64748B", marginBottom: 4 }}>Delivery</p>
                      <p style={{ fontSize: 13, fontWeight: 700 }}>{selectedGig.delivery || "5 days"}</p>
                    </div>
                    <div style={{ background: "#F4F7FB", borderRadius: 16, padding: "10px 12px", minWidth: 110 }}>
                      <p style={{ fontSize: 11, color: "#64748B", marginBottom: 4 }}>Revisions</p>
                      <p style={{ fontSize: 13, fontWeight: 700 }}>3</p>
                    </div>
                  </div>
                  <button className="btn-primary" style={{ width: "100%", padding: "14px 0" }} onClick={() => addToCart(selectedGig)}>Continue to Order</button>
                  <p style={{ fontSize: 12, color: "#64748B", marginTop: 14, lineHeight: 1.5 }}>Secure payment, escrow protection, and seller support included.</p>
                </div>

                <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 24, padding: 18, marginTop: 16 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Seller info</p>
                  <p style={{ fontSize: 13, color: "#475569", marginBottom: 10 }}>From: Pakistan</p>
                  <p style={{ fontSize: 13, color: "#475569", marginBottom: 10 }}>Response time: 1 hour</p>
                  <p style={{ fontSize: 13, color: "#475569" }}>Orders completed: {selectedGig.reviews || selectedGig.totalReviews || 0}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════ ORDERS PAGE ════════════════ */}
        {page === "orders" && (
          <div style={{ padding: "18px" }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 18 }}>My Orders 📋</h2>
            {orders.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: "#475569" }}>
                <div style={{ fontSize: 50, marginBottom: 16 }}>📋</div>
                <p style={{ marginBottom: 16 }}>No orders placed yet.</p>
                <button className="btn-primary" onClick={() => navigate("home")}>Browse Gigs</button>
              </div>
            ) : orders.map(order => (
              <div key={order._id || order.orderId} style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 16, padding: 16, marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 26 }}>{getGigIcon(order.gig || order)}</span>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{order.gig?.title || order.title}</p>
                      <p style={{ color: "#475569", fontSize: 11 }}>by {order.seller?.name || order.seller || order.seller?.username || "Seller"} · #{order._id || order.orderId}</p>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, background: order.status === "Completed" ? "rgba(56,239,125,0.1)" : order.status === "In Escrow" ? "rgba(0,198,255,0.1)" : "rgba(255,107,53,0.1)", color: order.status === "Completed" ? "#38ef7d" : order.status === "In Escrow" ? "#00C6FF" : "#FF6B35", padding: "3px 10px", borderRadius: 20, fontWeight: 600, whiteSpace: "nowrap" }}>{order.status}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ color: "#FF6B35", fontWeight: 800 }}>₨{(order.finalPrice || order.price).toLocaleString()}</span>
                  <span style={{ color: "#475569", fontSize: 12 }}>{order.date || (order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "—")}</span>
                </div>

                {order.status === "In Escrow" && (
                  <div style={{ background: "rgba(0,198,255,0.06)", border: "1px solid rgba(0,198,255,0.15)", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
                    <p style={{ fontSize: 11, color: "#00C6FF" }}>🔒 Funds are held in escrow. Release them once the work is completed.</p>
                  </div>
                )}

                <div style={{ display: "flex", gap: 8 }}>
                  {order.status === "In Escrow" && (
                    <button className="btn-green" style={{ flex: 1, padding: "9px", fontSize: 12 }} onClick={() => releaseEscrow(order)}>✅ Release Payment</button>
                  )}
                  {order.status === "Completed" && (
                    <button className="btn-primary" style={{ flex: 1, padding: "9px", fontSize: 12 }} onClick={() => { setReviewTarget(order); setShowReviewModal(true); }}>⭐ Review Dein</button>
                  )}
                  <button className="btn-ghost" style={{ padding: "9px 14px", fontSize: 12 }} onClick={() => { setDisputeOrder(order); setShowDispute(true); }}>🛡️ Dispute</button>
                  {order.status !== "Completed" && (
                    <button onClick={() => { setCancelOrder(order); setShowCancel(true); }} style={{ background: "none", border: "1px solid #D1D9E0", color: "#475569", padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12, fontFamily: "'Sora',sans-serif" }}>Cancel</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ════════════════ SAVED PAGE ════════════════ */}
        {page === "saved" && (
          <div style={{ padding: "18px" }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 18 }}>Saved Gigs ❤️</h2>
            {savedGigs.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: "#475569" }}>
                <div style={{ fontSize: 50, marginBottom: 16 }}>🤍</div>
                <p style={{ marginBottom: 16 }}>No saved gigs.</p>
                <button className="btn-primary" onClick={() => navigate("home")}>Explore Gigs</button>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {savedGigs.map(gig => (
                  <div key={gig._id || gig.id} className="gig-card" onClick={() => { setSelectedGig(gig); navigate("gigDetail"); }}>
                    <div style={{ height: 80, background: "rgba(255,107,53,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>{getGigIcon(gig)}</div>
                    <div style={{ padding: 10 }}>
                      <p style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>{gig.title}</p>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: "#FF6B35" }}>₨{gig.price.toLocaleString()}</span>
                        <button onClick={e => { e.stopPropagation(); toggleSave(gig); }} style={{ background: "none", border: "none", cursor: "pointer" }}>❤️</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════════════════ CHAT PAGE ════════════════ */}
        {page === "chat" && !activeChatId && (
          <div style={{ padding: "18px" }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 18 }}>Messages 💬</h2>
            {chatList.map(chat => (
              <div key={chat.id} onClick={() => setActiveChatId(chat.id)} style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 14, padding: "14px", marginBottom: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 46, height: 46, background: "linear-gradient(135deg,#FF6B35,#FF3D00)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{chat.img}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                    <span style={{ fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center" }}>
                      {chat.seller}
                      {chat.verified && <VerifiedBadge />}
                    </span>
                    <span style={{ fontSize: 11, color: "#475569" }}>{chat.time}</span>
                  </div>
                  <p style={{ fontSize: 12, color: "#666", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{chat.lastMsg}</p>
                </div>
                {chat.unread > 0 && <div style={{ width: 20, height: 20, background: "#FF6B35", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{chat.unread}</div>}
              </div>
            ))}
          </div>
        )}

        {/* ── Individual Chat ── */}
        {page === "chat" && activeChatId && activeChat && (
          <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 140px)" }}>
            <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid #E5E7EB" }}>
              <button style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", fontSize: 18 }} onClick={() => setActiveChatId(null)}>←</button>
              <div style={{ width: 36, height: 36, background: "linear-gradient(135deg,#FF6B35,#FF3D00)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>{activeChat.img}</div>
              <div>
                <p style={{ fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center" }}>{activeChat.seller}{activeChat.verified && <VerifiedBadge />}</p>
                <p style={{ fontSize: 11, color: "#38ef7d" }}>● Online</p>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
              {activeChat.messages.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: m.from === "me" ? "flex-end" : "flex-start" }}>
                  <div className={m.from === "me" ? "chat-bubble-me" : "chat-bubble-them"}>
                    <p>{m.text}</p>
                    <p style={{ fontSize: 10, opacity: 0.6, marginTop: 4, textAlign: "right" }}>{m.time}</p>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #E5E7EB", display: "flex", gap: 8 }}>
              <input className="input-field" placeholder="Type a message..." value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage()} style={{ flex: 1 }} />
              <button className="btn-primary" style={{ padding: "10px 16px" }} onClick={sendMessage}>Send</button>
            </div>
          </div>
        )}

        {/* ════════════════ PAYMENTS PAGE ════════════════ */}
        {page === "payments" && (
          <div style={{ padding: "18px" }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 18 }}>Payments 💳</h2>

            {/* Wallet Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
              <div style={{ background: "linear-gradient(135deg,#FF6B35,#FF3D00)", borderRadius: 16, padding: 16 }}>
                <p style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>Wallet Balance</p>
                <p style={{ fontSize: 22, fontWeight: 800 }}>₨{walletBalance.toLocaleString()}</p>
              </div>
              <div style={{ background: "linear-gradient(135deg,#00C6FF22,#0072FF22)", border: "1px solid rgba(0,198,255,0.25)", borderRadius: 16, padding: 16 }}>
                <p style={{ fontSize: 11, color: "#00C6FF", marginBottom: 4 }}>🔒 Escrow</p>
                <p style={{ fontSize: 22, fontWeight: 800, color: "#00C6FF" }}>₨{escrowBalance.toLocaleString()}</p>
              </div>
            </div>

            {/* Withdraw Button */}
            <button className="btn-primary" style={{ width: "100%", padding: 14, marginBottom: 20 }} onClick={() => setShowWithdraw(true)}>
              💸 Withdrawal Request
            </button>

            {/* Payment Methods */}
            <div style={{ marginBottom: 20 }}>
              <p className="section-header">Payment Methods</p>
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {[
                  { id: 'india', label: 'India' },
                  { id: 'usa', label: 'USA' },
                ].map(c => (
                  <button key={c.id} className={`cat-btn ${paymentCountry === c.id ? "active" : ""}`} onClick={() => {
                    setPaymentCountry(c.id);
                    setPaymentTab(paymentOptions[c.id][0].id);
                  }} style={{ flex: 1 }}>
                    {c.label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {currentPaymentMethods.map(m => (
                  <button key={m.id} className={`cat-btn ${paymentTab === m.id ? "active" : ""}`} onClick={() => setPaymentTab(m.id)} style={{ flex: 1 }}>
                    {m.label}
                  </button>
                ))}
              </div>
              <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 14, padding: 16 }}>
                <p style={{ fontSize: 13, color: "#64748B", marginBottom: 10 }}>{currentMethod.label} Account</p>
                <input
                  className="input-field"
                  value={paymentDetails[currentMethod.id]}
                  placeholder={currentMethod.placeholder}
                  onChange={e => setPaymentDetails({ ...paymentDetails, [currentMethod.id]: e.target.value })}
                />
                <button className="btn-primary" style={{ marginTop: 10, width: "100%", padding: 12 }} onClick={savePaymentAccount}>Save Account</button>
              </div>
            </div>

            {/* Transaction History */}
            <div>
              <p className="section-header">Transaction History</p>
              {transactionHistory.map(tx => (
                <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #E5E7EB" }}>
                  <div style={{ width: 38, height: 38, background: tx.type === "credit" ? "rgba(56,239,125,0.1)" : "rgba(255,68,68,0.1)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
                    {tx.type === "credit" ? "📥" : "📤"}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{tx.desc}</p>
                    <p style={{ fontSize: 11, color: "#475569" }}>{tx.date}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontSize: 14, fontWeight: 700, color: tx.type === "credit" ? "#38ef7d" : "#ff6b6b" }}>
                      {tx.type === "credit" ? "+" : "-"}₨{tx.amount.toLocaleString()}
                    </p>
                    <p style={{ fontSize: 10, color: "#475569" }}>{tx.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════ PROFILE PAGE ════════════════ */}
        {page === "profile" && (
          <div>
            <div style={{ padding: "22px 18px 0", background: "linear-gradient(180deg, rgba(255,107,53,0.07) 0%, transparent 100%)" }}>
              {/* Mode Toggle */}
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: 30, padding: "6px 14px" }}>
                  <span style={{ fontSize: 12, color: isSeller ? "#FF6B35" : "#475569", fontWeight: isSeller ? 700 : 400 }}>Seller</span>
                  <label className="switch">
                    <input type="checkbox" checked={!isSeller} onChange={() => setIsSeller(!isSeller)} />
                    <span className="slider" />
                  </label>
                  <span style={{ fontSize: 12, color: !isSeller ? "#FF6B35" : "#475569", fontWeight: !isSeller ? 700 : 400 }}>Buyer</span>
                </div>
              </div>

              {/* Avatar + Info */}
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                <div style={{ position: "relative" }}>
                  <div style={{ width: 68, height: 68, background: "linear-gradient(135deg,#FF6B35,#FF3D00)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>👤</div>
                  <div style={{ position: "absolute", bottom: 0, right: 0, background: "#38ef7d", borderRadius: "50%", width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, border: "2px solid #F4F7FB" }}>✓</div>
                </div>
                <div>
                  <h2 style={{ fontSize: 19, fontWeight: 800, display: "flex", alignItems: "center", gap: 6 }}>
                    {userProfile.name}
                    <VerifiedBadge />
                  </h2>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <p style={{ color: "#666", fontSize: 12, maxWidth: 420 }}>{userProfile.bio}</p>
                    </div>
                    <button className="btn-ghost" style={{ padding: "8px 14px", fontSize: 12 }} onClick={() => { setEditProfileForm({ name: userProfile.name, bio: userProfile.bio, role: userProfile.role }); setShowEditProfile(true); }}>Edit Profile</button>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                    <span style={{ fontSize: 11, background: "rgba(0,198,255,0.1)", color: "#00C6FF", padding: "2px 8px", borderRadius: 20, fontWeight: 600 }}>⭐ Pro {isSeller ? "Seller" : "Buyer"}</span>
                    <span style={{ fontSize: 11, background: "rgba(255,107,53,0.1)", color: "#FF6B35", padding: "2px 8px", borderRadius: 20, fontWeight: 600 }}>🔥 {loginStreak}d Streak</span>
                  </div>
                </div>
              </div>

              {/* Profile Completion */}
              <ProfileCompletionMeter pct={profileCompletion} />

              {/* Earnings Card */}
              <div className="earn-card" style={{ marginBottom: 18 }}>
                <p style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>Total Earnings</p>
                <p style={{ fontSize: 30, fontWeight: 800, marginBottom: 10 }}>₨{(walletBalance + totalEarnings).toLocaleString()}</p>
                <div style={{ display: "flex", gap: 20 }}>
                  <div><p style={{ fontSize: 10, opacity: 0.7 }}>Active Gigs</p><p style={{ fontWeight: 700 }}>{myGigs.length}</p></div>
                  <div><p style={{ fontSize: 10, opacity: 0.7 }}>Orders</p><p style={{ fontWeight: 700 }}>{orders.length}</p></div>
                  <div><p style={{ fontSize: 10, opacity: 0.7 }}>Rating</p><p style={{ fontWeight: 700 }}>5.0 ★</p></div>
                  <div><p style={{ fontSize: 10, opacity: 0.7 }}>Escrow</p><p style={{ fontWeight: 700 }}>₨{escrowBalance.toLocaleString()}</p></div>
                </div>
              </div>

              {/* Skill Tags */}
              <div style={{ marginBottom: 18 }}>
                <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Skill Tags 🏷️</p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  {skillTags.map(s => (
                    <span key={s} style={{ fontSize: 12, background: "rgba(255,107,53,0.1)", color: "#FF6B35", border: "1px solid rgba(255,107,53,0.25)", padding: "4px 12px", borderRadius: 20, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}
                      onClick={() => { setSkillTags(skillTags.filter(t => t !== s)); }}>
                      {s} <span style={{ opacity: 0.6 }}>×</span>
                    </span>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input className="input-field" placeholder="Add a new skill..." value={newSkill} onChange={e => setNewSkill(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && newSkill.trim()) { setSkillTags([...skillTags, newSkill.trim()]); setNewSkill(""); setProfileCompletion(Math.min(100, profileCompletion + 3)); }}} />
                  <button className="btn-primary" style={{ padding: "10px 16px", flexShrink: 0 }} onClick={() => { if (newSkill.trim()) { setSkillTags([...skillTags, newSkill.trim()]); setNewSkill(""); setProfileCompletion(Math.min(100, profileCompletion + 3)); }}}>+</button>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div style={{ borderBottom: "1px solid #E5E7EB", display: "flex", padding: "0 18px", overflowX: "auto" }}>
              {["gigs", "analytics", "settings"].map(tab => (
                <button key={tab} className={`tab-btn ${profileTab === tab ? "active" : ""}`} onClick={() => setProfileTab(tab)}>
                  {tab === "gigs" ? "My Gigs" : tab === "analytics" ? "Analytics" : "Settings"}
                </button>
              ))}
            </div>

            <div style={{ padding: "18px" }}>
              {/* ── MY GIGS TAB ── */}
              {profileTab === "gigs" && (
                <div>
                  <button className="btn-primary" style={{ width: "100%", marginBottom: 18, padding: 14 }} onClick={() => setShowAddGig(true)}>+ Post a New Gig 🚀</button>
                  {myGigs.length === 0 ? (
                    <div style={{ textAlign: "center", padding: 40, color: "#475569" }}>
                      <div style={{ fontSize: 40, marginBottom: 12 }}>📝</div>
                      <p>Post your first gig!</p>
                    </div>
                  ) : myGigs.map(g => (
                    <div key={g.id} style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 14, padding: 16, marginBottom: 12 }}>
                      <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 10 }}>
                        <div style={{ fontSize: 32 }}>{g.img}</div>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{g.title}</p>
                          <p style={{ color: "#FF6B35", fontWeight: 700 }}>₨{g.price.toLocaleString()}</p>
                        </div>
                        <span style={{ fontSize: 11, background: "rgba(56,239,125,0.1)", color: "#38ef7d", padding: "3px 8px", borderRadius: 20 }}>● Live</span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                        {[["👁️", "Views", g.views || 0], ["🖱️", "Clicks", g.clicks || 0], ["📦", "Orders", 0]].map(([ic, label, val]) => (
                          <div key={label} style={{ background: "#F4F7FB", borderRadius: 8, padding: "8px", textAlign: "center" }}>
                            <p style={{ fontSize: 16 }}>{ic}</p>
                            <p style={{ fontSize: 10, color: "#475569", marginBottom: 2 }}>{label}</p>
                            <p style={{ fontSize: 14, fontWeight: 700 }}>{val}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ── ANALYTICS TAB ── */}
              {profileTab === "analytics" && (
                <div>
                  {/* Stats Grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                    {[["📈", "Profile Views", "2,840"], ["💰", "Total Earned", `₨${walletBalance.toLocaleString()}`], ["⭐", "Avg Rating", "5.0"], ["✅", "Completion", "98%"], ["🕒", "Response Time", "1 hr"], ["🔥", "In Queue", orders.filter(o => o.status === "In Escrow").length.toString()]].map(([icon, label, val]) => (
                      <div key={label} className="stat-card">
                        <div style={{ fontSize: 22, marginBottom: 5 }}>{icon}</div>
                        <div style={{ fontSize: 11, color: "#475569", marginBottom: 3 }}>{label}</div>
                        <div style={{ fontSize: 17, fontWeight: 800 }}>{val}</div>
                      </div>
                    ))}
                  </div>

                  {/* Weekly Earnings Chart */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 16, padding: "16px", marginBottom: 20 }}>
                    <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Weekly Earnings 📊</p>
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 100 }}>
                      {weeklyEarnings.map((w, i) => {
                        const max = Math.max(...weeklyEarnings.map(x => x.amount));
                        const pct = (w.amount / max) * 100;
                        return (
                          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                            <div className="chart-bar" style={{ width: "100%", height: `${pct}%` }} title={`₨${w.amount.toLocaleString()}`} />
                            <span style={{ fontSize: 9, color: "#475569" }}>{w.week}</span>
                          </div>
                        );
                      })}
                    </div>
                    <p style={{ fontSize: 11, color: "#475569", marginTop: 10 }}>Total this month: <span style={{ color: "#FF6B35", fontWeight: 700 }}>₨{weeklyEarnings.reduce((s, w) => s + w.amount, 0).toLocaleString()}</span></p>
                  </div>

                  {/* Click-through Rate */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 16, padding: "16px" }}>
                    <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Gig Performance</p>
                    {initialGigs.slice(0, 3).map(g => {
                      const ctr = g.clicks > 0 ? ((g.clicks / g.views) * 100).toFixed(1) : 0;
                      return (
                        <div key={g.id} style={{ marginBottom: 14 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                            <span style={{ fontSize: 12, fontWeight: 600 }}>{g.title.slice(0, 25)}...</span>
                            <span style={{ fontSize: 12, color: "#FF6B35", fontWeight: 700 }}>{ctr}% CTR</span>
                          </div>
                          <div className="progress-bar">
                            <div className="progress-fill" style={{ width: `${ctr * 5}%` }} />
                          </div>
                          <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
                            <span style={{ fontSize: 10, color: "#475569" }}>👁️ {g.views.toLocaleString()} views</span>
                            <span style={{ fontSize: 10, color: "#475569" }}>🖱️ {g.clicks} clicks</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── SETTINGS TAB ── */}
              {profileTab === "settings" && (
                <div>
                  {[
                    ["👤", "Edit Profile", () => { setEditProfileForm({ name: userProfile.name, bio: userProfile.bio, role: userProfile.role }); setShowEditProfile(true); }],
                    ["🔔", "Notifications", () => setShowNotifs(true)],
                    ["💳", "Payment Methods", () => navigate("payments")],
                    ["🎁", "Referral Program", () => setShowReferral(true)],
                    ["🔐", "Security", () => showToast("Coming soon!", "info")],
                    ["❓", "Help & Support", () => showToast("Coming soon!", "info")],
                    ["🚪", "Logout", () => { logout(); showToast("Logged out successfully!", "info"); }],
                  ].map(([icon, label, action]) => (
                    <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 0", borderBottom: "1px solid #E5E7EB", cursor: "pointer" }} onClick={action}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 18 }}>{icon}</span>
                        <span style={{ fontSize: 14 }}>{label}</span>
                      </div>
                      <span style={{ color: "#333" }}>›</span>
                    </div>
                  ))}

                  <div style={{ marginTop: 24, background: "#FFFFFF", borderRadius: 16, border: "1px solid #E5E7EB", padding: 18 }}>
                    <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Payment Account Settings</p>
                    <div style={{ display: "grid", gap: 12 }}>
                      <label style={{ fontSize: 12, color: "#475569" }}>JazzCash Number</label>
                      <input className="input-field" value={paymentDetails.jazzcash} onChange={e => setPaymentDetails({ ...paymentDetails, jazzcash: e.target.value })} placeholder="JazzCash account number" />

                      <label style={{ fontSize: 12, color: "#475569" }}>EasyPaisa Number</label>
                      <input className="input-field" value={paymentDetails.easypaisa} onChange={e => setPaymentDetails({ ...paymentDetails, easypaisa: e.target.value })} placeholder="EasyPaisa account number" />

                      <label style={{ fontSize: 12, color: "#475569" }}>PayPal Email</label>
                      <input className="input-field" value={paymentDetails.paypal} onChange={e => setPaymentDetails({ ...paymentDetails, paypal: e.target.value })} placeholder="PayPal email" />

                      <label style={{ fontSize: 12, color: "#475569" }}>Bank Account Number</label>
                      <input className="input-field" value={paymentDetails.bank} onChange={e => setPaymentDetails({ ...paymentDetails, bank: e.target.value })} placeholder="Bank account number" />

                      <button className="btn-primary" style={{ width: "100%", padding: 12, marginTop: 6 }} onClick={saveProfilePaymentAccounts}>Save Payment Settings</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── BOTTOM NAV ── */}
      <div className="bottom-nav">
        {[
          ["🏠", "Home", "home"],
          ["📋", "Orders", "orders"],
          ["💳", "Payments", "payments"],
          ["❤️", "Saved", "saved"],
          ["👤", "Profile", "profile"],
        ].map(([icon, label, pg]) => (
          <button key={pg} className={`nav-btn ${page === pg ? "active" : ""}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 10 }} onClick={() => navigate(pg)}>
            <span style={{ fontSize: 19 }}>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {/* ══════════════════ MODALS ══════════════════ */}

      {/* Cart Modal */}
      {showCart && (
        <div className="overlay" onClick={() => setShowCart(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h3 style={{ fontWeight: 800, fontSize: 17 }}>Cart 🛒 ({cart.length})</h3>
              <button style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontSize: 20 }} onClick={() => setShowCart(false)}>✕</button>
            </div>
            {cart.length === 0 ? (
              <div style={{ textAlign: "center", padding: 40, color: "#475569" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🛒</div>
                <p>Your cart is empty!</p>
              </div>
            ) : (
              <>
                {cart.map(item => (
                  <div key={item.id} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: "1px solid #E5E7EB" }}>
                    <div style={{ fontSize: 28 }}>{item.img}</div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{item.title}</p>
                      <p style={{ color: "#FF6B35", fontWeight: 700 }}>₨{item.price.toLocaleString()}</p>
                    </div>
                    <button onClick={() => setCart(cart.filter(c => c.id !== item.id))} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 16 }}>✕</button>
                  </div>
                ))}
                {/* Promo Code */}
                <div style={{ padding: "14px 0", borderBottom: "1px solid #E5E7EB" }}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input className="input-field" placeholder="Promo code (e.g. SKILL10)" value={promoCode} onChange={e => setPromoCode(e.target.value)} disabled={promoApplied} />
                    <button className="btn-ghost" style={{ flexShrink: 0 }} onClick={applyPromo} disabled={promoApplied}>{promoApplied ? "✓ Applied" : "Apply"}</button>
                  </div>
                  {promoApplied && <p style={{ fontSize: 11, color: "#38ef7d", marginTop: 6 }}>🎁 10% discount apply ho gaya!</p>}
                </div>
                {/* Escrow notice */}
                <div style={{ padding: "10px 0", display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 16 }}>🔒</span>
                  <p style={{ fontSize: 11, color: "#666", lineHeight: 1.5 }}>Funds are securely held in escrow and released only after work is completed.</p>
                </div>
                <div style={{ padding: "12px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <p style={{ color: "#666", fontSize: 12 }}>Total</p>
                    {promoApplied && <p style={{ fontSize: 11, color: "#666", textDecoration: "line-through" }}>₨{cart.reduce((s, i) => s + i.price, 0).toLocaleString()}</p>}
                    <p style={{ fontSize: 20, fontWeight: 800, color: "#FF6B35" }}>₨{Math.round(cart.reduce((s, i) => s + i.price, 0) * (promoApplied ? 0.9 : 1)).toLocaleString()}</p>
                  </div>
                  <button className="btn-primary" style={{ padding: "12px 24px" }} onClick={checkout}>Checkout 🔒</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Notifications Modal */}
      {showNotifs && (
        <div className="overlay" onClick={() => setShowNotifs(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontWeight: 800, fontSize: 17 }}>Notifications 🔔</h3>
              <div style={{ display: "flex", gap: 8 }}>
                {unreadNotifs > 0 && <button className="btn-ghost" style={{ padding: "6px 12px", fontSize: 11 }} onClick={handleMarkAllRead}>Mark all read</button>}
                <button style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontSize: 20 }} onClick={() => setShowNotifs(false)}>✕</button>
              </div>
            </div>
            {notifs.map(n => (
              <div key={n.id} onClick={() => setNotifs(notifs.map(x => x.id === n.id ? { ...x, read: true } : x))} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: "1px solid #E5E7EB", cursor: "pointer", opacity: n.read ? 0.6 : 1 }}>
                <div style={{ width: 40, height: 40, background: n.read ? "#F8FAFC" : "rgba(255,107,53,0.12)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{n.icon}</div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, lineHeight: 1.4, marginBottom: 3 }}>{n.msg}</p>
                  <p style={{ fontSize: 11, color: "#475569" }}>{n.time}</p>
                </div>
                {!n.read && <div className="msg-dot" style={{ marginTop: 6 }} />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {showEditProfile && (
        <div className="modal-center" onClick={() => setShowEditProfile(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: 17, marginBottom: 18 }}>Edit Profile</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 6 }}>Name</label>
                <input className="input-field" value={editProfileForm.name} onChange={e => setEditProfileForm({ ...editProfileForm, name: e.target.value })} placeholder="Your full name" />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 6 }}>Bio</label>
                <textarea className="input-field" rows={3} value={editProfileForm.bio} onChange={e => setEditProfileForm({ ...editProfileForm, bio: e.target.value })} placeholder="Describe your skills and services" style={{ resize: "none" }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 6 }}>You are</label>
                <select className="input-field" value={editProfileForm.role} onChange={e => setEditProfileForm({ ...editProfileForm, role: e.target.value })}>
                  <option value="seller">Seller</option>
                  <option value="buyer">Buyer</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowEditProfile(false)}>Cancel</button>
                <button className="btn-primary" style={{ flex: 1 }} onClick={saveProfileInfo}>Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Gig Modal */}
      {showAddGig && (
        <div className="overlay" onClick={() => setShowAddGig(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h3 style={{ fontWeight: 800, fontSize: 17 }}>Post a New Gig 🚀</h3>
              <button style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontSize: 20 }} onClick={() => setShowAddGig(false)}>✕</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[["Gig Title *", "text", "e.g. Professional Logo Design", "title"], ["Price (₨) *", "number", "2500", "price"], ["Delivery", "text", "3 days", "delivery"]].map(([label, type, ph, key]) => (
                <div key={key}>
                  <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 5 }}>{label}</label>
                  <input className="input-field" type={type} placeholder={ph} value={newGig[key]} onChange={e => setNewGig({ ...newGig, [key]: e.target.value })} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 5 }}>Category *</label>
                <select className="input-field" value={newGig.category} onChange={e => setNewGig({ ...newGig, category: e.target.value })}>
                  {categories.filter(c => c.id !== "all").map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 5 }}>Description</label>
                <textarea className="input-field" placeholder="Describe your service..." rows={3} value={newGig.description} onChange={e => setNewGig({ ...newGig, description: e.target.value })} style={{ resize: "none" }} />
              </div>
              <div style={{ background: "#F4F7FB", borderRadius: 12, padding: "12px", border: "1px dashed #CBD5E1", textAlign: "center", cursor: "pointer" }} onClick={() => showToast("Portfolio upload coming soon!", "info")}>
                <p style={{ fontSize: 14, marginBottom: 4 }}>📁</p>
                <p style={{ fontSize: 12, color: "#666" }}>Upload Portfolio / Work Samples</p>
              </div>
              <button className="btn-primary" style={{ padding: 14 }} onClick={publishGig}>Publish Gig 🚀</button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && reviewTarget && (
        <div className="modal-center" onClick={() => setShowReviewModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: 17, marginBottom: 18 }}>Leave a Review ⭐</h3>
            <p style={{ fontSize: 13, color: "#64748B", marginBottom: 16 }}>{reviewTarget.title}</p>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, justifyContent: "center" }}>
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} onClick={() => setReviewRating(s)} style={{ background: "none", border: "none", fontSize: 28, cursor: "pointer", color: s <= reviewRating ? "#FFD700" : "#333" }}>★</button>
              ))}
            </div>
            <textarea className="input-field" placeholder="Share your experience..." rows={3} value={reviewText} onChange={e => setReviewText(e.target.value)} style={{ marginBottom: 14, resize: "none" }} />
            <button className="btn-primary" style={{ width: "100%", padding: 14 }} onClick={() => { setShowReviewModal(false); setReviewText(""); setReviewRating(5); showToast("Review submitted! ⭐"); }}>Submit Review</button>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {showDispute && disputeOrder && (
        <div className="modal-center" onClick={() => setShowDispute(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>File a Dispute 🛡️</h3>
            <p style={{ fontSize: 12, color: "#666", marginBottom: 18 }}>Order #{disputeOrder._id || disputeOrder.orderId} · {disputeOrder.gig?.title || disputeOrder.title}</p>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 8 }}>Select a reason</label>
              {["Work was not delivered", "Poor quality of work", "Seller is not responding", "Other"].map(r => (
                <div key={r} onClick={() => setDisputeReason(r)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, marginBottom: 6, cursor: "pointer", background: disputeReason === r ? "rgba(255,107,53,0.1)" : "#F4F7FB", border: `1px solid ${disputeReason === r ? "#FF6B35" : "#E5E7EB"}` }}>
                  <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${disputeReason === r ? "#FF6B35" : "#444"}`, background: disputeReason === r ? "#FF6B35" : "none" }} />
                  <span style={{ fontSize: 13 }}>{r}</span>
                </div>
              ))}
            </div>
            <textarea className="input-field" placeholder="Provide additional details..." rows={3} style={{ marginBottom: 14, resize: "none" }} onChange={e => setDisputeReason(e.target.value)} value={disputeReason} />
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowDispute(false)}>Cancel</button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={async () => { await handleRaiseDispute(); setShowDispute(false); setDisputeReason(""); }}>Submit Dispute</button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {showCancel && cancelOrder && (
        <div className="modal-center" onClick={() => setShowCancel(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: 17, marginBottom: 8 }}>Cancel Order</h3>
            <p style={{ fontSize: 13, color: "#64748B", marginBottom: 18 }}>Order #{cancelOrder._id || cancelOrder.orderId} will be cancelled and funds returned from escrow if eligible.</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowCancel(false)}>Go Back</button>
              <button style={{ flex: 1, background: "rgba(255,68,68,0.15)", border: "1px solid #ff4444", color: "#ff4444", padding: "10px 22px", borderRadius: 10, cursor: "pointer", fontFamily: "'Sora',sans-serif", fontWeight: 600, fontSize: 13 }} onClick={async () => { await handleCancelOrder(); setShowCancel(false); }}>Yes, Cancel Order</button>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawal Modal */}
      {showWithdraw && (
        <div className="modal-center" onClick={() => setShowWithdraw(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>Withdrawal Request 💸</h3>
            <p style={{ fontSize: 12, color: "#64748B", marginBottom: 18 }}>Available: ₨{walletBalance.toLocaleString()}</p>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 8 }}>Country</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                {[
                  { id: 'india', label: 'India' },
                  { id: 'usa', label: 'USA' },
                ].map(c => (
                  <button key={c.id} className={`cat-btn ${paymentCountry === c.id ? "active" : ""}`} onClick={() => {
                    setPaymentCountry(c.id);
                    setPaymentTab(paymentOptions[c.id][0].id);
                  }} style={{ flex: 1 }}>
                    {c.label}
                  </button>
                ))}
              </div>
              <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 8 }}>Withdrawal Method</label>
              <div style={{ display: "flex", gap: 8 }}>
                {currentPaymentMethods.map(m => (
                  <button key={m.id} className={`cat-btn ${paymentTab === m.id ? "active" : ""}`} onClick={() => setPaymentTab(m.id)} style={{ flex: 1 }}>{m.label}</button>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 8 }}>{currentMethod.label} Details</label>
              <input className="input-field" placeholder={currentMethod.placeholder} value={paymentDetails[currentMethod.id] || ""} onChange={e => setPaymentDetails({ ...paymentDetails, [currentMethod.id]: e.target.value })} />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: "#64748B", display: "block", marginBottom: 6 }}>Amount (minimum Rs 500)</label>
              <input className="input-field" type="number" placeholder="₨500" value={withdrawAmt} onChange={e => setWithdrawAmt(e.target.value)} />
            </div>
            <div style={{ background: "rgba(0,198,255,0.06)", border: "1px solid rgba(0,198,255,0.15)", borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
              <p style={{ fontSize: 11, color: "#00C6FF" }}>⏱️ Processing time: 1-2 business days</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowWithdraw(false)}>Cancel</button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={requestWithdrawal}>Submit Request</button>
            </div>
          </div>
        </div>
      )}

      {/* Filters Modal */}
      {showFilters && (
        <div className="overlay" onClick={() => setShowFilters(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h3 style={{ fontWeight: 800, fontSize: 17 }}>Advanced Filters ⚙️</h3>
              <button style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontSize: 20 }} onClick={() => setShowFilters(false)}>✕</button>
            </div>

            {/* Price Range */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 10 }}>Price Range</label>
              <div style={{ display: "flex", gap: 8 }}>
                {[[0, 2000, "Under ₨2K"], [0, 5000, "Under ₨5K"], [0, 10000, "Under ₨10K"], [0, 20000, "All"]].map(([min, max, label]) => (
                  <button key={label} className={`filter-chip ${priceRange[1] === max ? "active" : ""}`} onClick={() => setPriceRange([min, max])}>{label}</button>
                ))}
              </div>
            </div>

            {/* Delivery Time */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 10 }}>Delivery Time</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[["all", "Any"], ["2", "≤ 2 days"], ["5", "≤ 5 days"], ["7", "≤ 7 days"]].map(([val, label]) => (
                  <button key={val} className={`filter-chip ${filterDelivery === val ? "active" : ""}`} onClick={() => setFilterDelivery(val)}>{label}</button>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 10 }}>Minimum Rating</label>
              <div style={{ display: "flex", gap: 8 }}>
                {[["all", "Any"], ["4", "4+★"], ["4.5", "4.5+★"], ["5", "5★"]].map(([val, label]) => (
                  <button key={val} className={`filter-chip ${filterRating === val ? "active" : ""}`} onClick={() => setFilterRating(val)}>{label}</button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => { setPriceRange([0, 20000]); setFilterDelivery("all"); setFilterRating("all"); setShowFilters(false); showToast("Filters reset ho gaye"); }}>Reset</button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={() => { setShowFilters(false); showToast(`${filteredGigs.length} gigs mile!`); }}>Apply Filters</button>
            </div>
          </div>
        </div>
      )}

      {/* Referral Modal */}
      {showReferral && (
        <div className="modal-center" onClick={() => setShowReferral(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 50, marginBottom: 12 }}>🤝</div>
            <h3 style={{ fontWeight: 800, fontSize: 19, marginBottom: 8 }}>Invite a Friend!</h3>
            <p style={{ fontSize: 13, color: "#64748B", marginBottom: 20 }}>Share your referral link. When a friend joins, both of you get <span style={{ color: "#FF6B35", fontWeight: 700 }}>₨500</span> bonus!</p>

            <div style={{ background: "#F4F7FB", border: "1px solid #D1D9E0", borderRadius: 12, padding: "12px 16px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, color: "#64748B", fontFamily: "monospace" }}>skillbazar.pk/ref/SKB2024</span>
              <button className="btn-primary" style={{ padding: "7px 14px", fontSize: 12 }} onClick={() => showToast("Link copied! 📋")}>Copy</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
              {[["👥", "Friends Invited", "3"], ["💰", "Bonus Earned", "₨1,500"], ["⏳", "Pending", "₨500"]].map(([ic, label, val]) => (
                <div key={label} style={{ background: "#F4F7FB", borderRadius: 10, padding: "10px 8px" }}>
                  <p style={{ fontSize: 18 }}>{ic}</p>
                  <p style={{ fontSize: 10, color: "#475569", marginTop: 4 }}>{label}</p>
                  <p style={{ fontSize: 14, fontWeight: 700, color: "#FF6B35" }}>{val}</p>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              {["📱 WhatsApp", "🔗 Link", "📧 Email"].map(s => (
                <button key={s} className="btn-ghost" style={{ fontSize: 12, padding: "8px 12px" }} onClick={() => showToast(`${s.split(" ")[1]} se share kiya!`)}>{s}</button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
