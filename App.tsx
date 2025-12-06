
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, useNavigate, Navigate, useParams } from 'react-router-dom';
import { 
  Calendar, Users, TrendingUp, Package as PackageIcon, 
  Sparkles, CheckCircle, Clock, 
  AlertTriangle, LogOut, Scissors, User, Plus, X,
  Edit, Trash2, Save, Power, CircleDot, DollarSign, History,
  ShoppingCart, CreditCard, Star, Settings, MessageCircle,
  Building, Lock, Globe, Shield, MapPin, Briefcase, Gift, CalendarCheck, Home, Tag, UserCheck, Smartphone, Camera, Image as ImageIcon, Video, Upload, ArrowRight, ThumbsUp, Award, BadgeCheck, Send, MessageSquare, Archive, BellOff, Bell, Eye, UserMinus, LayoutGrid, Store
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

import { 
  MOCK_SERVICES, MOCK_STAFF, MOCK_INVENTORY, MOCK_APPOINTMENTS, TIME_SLOTS, 
  MOCK_ATTENDANCE_HISTORY, MOCK_CUSTOMERS, INITIAL_SETTINGS, MOCK_REVIEWS, 
  MOCK_SHOPS, MOCK_ADMINS, SUPER_ADMIN_EMAIL, MOCK_PACKAGES, MOCK_CHATS, MOCK_MESSAGES, MOCK_BRANDS
} from './constants';
import { 
  Service, Staff, InventoryItem, Appointment, UserRole, AttendanceRecord, 
  Customer, UserProfile, PaymentMode, Review, GlobalSettings, Shop, Package, ChatSession, ChatMessage, Brand
} from './types';
import { getBusinessInsights, getStyleConsultation, generateVirtualHairstyle } from './services/geminiService';

// --- CONSTANTS FOR SINGLE SHOP MODE ---
const DEFAULT_SHOP_ID = 'shop1'; 

// --- Components ---

const LiveClock: React.FC = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-dark-900/50 p-4 rounded-xl border border-dark-700 text-center mb-6">
      <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">{time.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <p className="text-3xl font-bold text-gold-500 font-mono tracking-wider">{time.toLocaleTimeString()}</p>
    </div>
  );
};

// --- Shared Components ---

const ReviewModal: React.FC<{
  isOpen: boolean,
  onClose: () => void,
  onSubmit: (rating: number, comment: string) => void
}> = ({ isOpen, onClose, onSubmit }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
      <div className="bg-dark-800 p-6 rounded-2xl border border-gold-500/30 w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X size={20}/></button>
        <h2 className="text-2xl font-bold text-white mb-2">Write a Review</h2>
        <p className="text-gray-400 text-sm mb-6">Share your experience with us.</p>
        
        <div className="flex justify-center gap-2 mb-6">
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} onClick={() => setRating(star)} className="transition-transform hover:scale-110">
              <Star 
                size={32} 
                className={star <= rating ? "fill-gold-500 text-gold-500" : "text-gray-600"} 
              />
            </button>
          ))}
        </div>

        <textarea 
          className="w-full bg-dark-900 border border-dark-600 rounded-xl p-4 text-white mb-4 focus:border-gold-500 outline-none h-32 resize-none"
          placeholder="Tell us what you liked..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <button 
          onClick={() => { onSubmit(rating, comment); onClose(); setComment(''); setRating(5); }}
          className="w-full bg-gold-500 text-black font-bold py-3 rounded-xl hover:bg-gold-600"
        >
          Submit Review
        </button>
      </div>
    </div>
  );
};

// --- Chat System ---

const ChatSystem: React.FC<{
  currentUser: UserProfile,
  chats: ChatSession[],
  messages: ChatMessage[],
  staff: Staff[],
  onSendMessage: (sessionId: string, text: string) => void,
  onAssignStaff: (sessionId: string, staffId: string) => void
}> = ({ currentUser, chats, messages, staff, onSendMessage, onAssignStaff }) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (currentUser.role === UserRole.CUSTOMER) {
      const myChat = chats.find(c => c.customerId === currentUser.id && c.shopId === (currentUser.shopId || DEFAULT_SHOP_ID));
      if (myChat) setSelectedSessionId(myChat.id);
    }
  }, [currentUser, chats]);

  // Check for passed session ID from location state (e.g. from ChatManager)
  useEffect(() => {
    if (location.state && (location.state as any).sessionId) {
      setSelectedSessionId((location.state as any).sessionId);
    }
  }, [location.state]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedSessionId]);

  const filteredChats = useMemo(() => {
    // Admins see all unarchived chats
    if (currentUser.role === UserRole.ADMIN) return chats.filter(c => c.shopId === currentUser.shopId && !c.isArchived);
    if (currentUser.role === UserRole.STAFF) return chats.filter(c => c.participantIds.includes(currentUser.id) && !c.isArchived);
    return [];
  }, [chats, currentUser]);

  const activeMessages = messages.filter(m => m.sessionId === selectedSessionId);
  const activeSession = chats.find(c => c.id === selectedSessionId);

  const handleSend = () => {
    if (inputText.trim() && selectedSessionId) {
      onSendMessage(selectedSessionId, inputText);
      setInputText('');
    }
  };

  return (
    <div className="flex h-[calc(100vh-100px)] bg-dark-800 rounded-2xl border border-dark-700 overflow-hidden">
      {/* Sidebar List (Only for Admin/Staff) */}
      {currentUser.role !== UserRole.CUSTOMER && (
        <div className="w-80 border-r border-dark-700 flex flex-col hidden md:flex">
          <div className="p-4 border-b border-dark-700 bg-dark-900/50">
            <h3 className="font-bold text-white flex items-center gap-2">
              <MessageSquare size={18} className="text-gold-500"/> Messages
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredChats.length === 0 && <p className="p-4 text-gray-500 text-sm">No active chats.</p>}
            {filteredChats.map(chat => (
              <div 
                key={chat.id} 
                onClick={() => setSelectedSessionId(chat.id)}
                className={`p-4 cursor-pointer hover:bg-dark-700 transition-colors border-b border-dark-700/50 ${selectedSessionId === chat.id ? 'bg-dark-700 border-l-4 border-l-gold-500' : ''}`}
              >
                 <div className="flex justify-between mb-1">
                   <span className="font-bold text-white flex items-center gap-1">
                     {chat.customerName}
                     {chat.isMuted && <BellOff size={12} className="text-gray-500"/>}
                   </span>
                   <span className="text-xs text-gray-500">{new Date(chat.lastMessageAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                 </div>
                 <p className="text-sm text-gray-400 truncate">{chat.lastMessage}</p>
                 {chat.participantIds.length > 2 && <span className="text-xs bg-blue-900/50 text-blue-300 px-1 rounded mt-1 inline-block">Group Chat</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Window */}
      <div className="flex-1 flex flex-col bg-dark-900">
        {selectedSessionId && activeSession ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-dark-700 flex justify-between items-center bg-dark-800">
               <div>
                 <h3 className="font-bold text-white text-lg flex items-center gap-2">
                   {currentUser.role === UserRole.CUSTOMER ? 'Shop Support' : activeSession.customerName}
                   {activeSession.isMuted && <span className="text-xs bg-gray-700 px-2 py-0.5 rounded text-gray-400 flex items-center gap-1"><BellOff size={10}/> Muted</span>}
                 </h3>
                 <p className="text-xs text-green-400 flex items-center gap-1"><CircleDot size={8}/> Online</p>
               </div>
               
               <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      const phone = currentUser.role === UserRole.CUSTOMER ? '923000000001' : '923001234567'; // Mock numbers
                      window.open(`https://wa.me/${phone}`, '_blank');
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
                  >
                    <Smartphone size={16}/> WhatsApp
                  </button>

                  {currentUser.role === UserRole.ADMIN && (
                    <div className="relative group">
                       <button className="bg-dark-700 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-2 border border-dark-600 hover:bg-dark-600">
                         <Users size={16}/> Add Staff
                       </button>
                       <div className="absolute right-0 top-full mt-2 w-48 bg-dark-800 border border-dark-600 rounded-lg shadow-xl hidden group-hover:block z-50">
                          {staff.map(s => (
                            <button 
                              key={s.id}
                              disabled={activeSession.participantIds.includes(s.id)}
                              onClick={() => onAssignStaff(activeSession.id, s.id)}
                              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-dark-700 disabled:opacity-50"
                            >
                              {s.name} {activeSession.participantIds.includes(s.id) && '(Added)'}
                            </button>
                          ))}
                       </div>
                    </div>
                  )}
               </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeMessages.map(msg => {
                const isMe = msg.senderId === currentUser.id;
                const isSystem = msg.role === 'SYSTEM';

                if (isSystem) {
                   return (
                     <div key={msg.id} className="flex justify-center my-4">
                        <span className="bg-dark-700 text-gray-400 text-xs px-3 py-1 rounded-full border border-dark-600">{msg.content}</span>
                     </div>
                   )
                }

                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] p-3 rounded-xl ${isMe ? 'bg-gold-500 text-black rounded-tr-none' : 'bg-dark-700 text-white rounded-tl-none'}`}>
                       {!isMe && <p className="text-xs font-bold mb-1 opacity-50">{msg.senderName}</p>}
                       {msg.content}
                       <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-black/60' : 'text-gray-400'}`}>
                         {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                       </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-dark-800 border-t border-dark-700 flex gap-2">
               <input 
                 value={inputText}
                 onChange={e => setInputText(e.target.value)}
                 onKeyDown={e => e.key === 'Enter' && handleSend()}
                 placeholder="Type a message..."
                 className="flex-1 bg-dark-900 border border-dark-600 rounded-xl px-4 text-white focus:border-gold-500 outline-none"
               />
               <button onClick={handleSend} className="bg-gold-500 hover:bg-gold-600 text-black p-3 rounded-xl">
                 <Send size={20} />
               </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500 flex-col p-4 text-center">
             <MessageCircle size={48} className="mb-4 opacity-20"/>
             <p>Select a conversation to start chatting.</p>
             {currentUser.role === UserRole.CUSTOMER && !selectedSessionId && (
               <button 
                  onClick={() => onSendMessage('new_init', 'Hello!')} // Simplified logic for demo
                  className="mt-4 bg-gold-500 text-black px-6 py-2 rounded-lg font-bold"
               >
                 Start Chat
               </button>
             )}
          </div>
        )}
      </div>
    </div>
  );
};

// --- Admin Chat Manager ---

const ChatManager: React.FC<{
  chats: ChatSession[],
  staff: Staff[],
  onToggleArchive: (id: string) => void,
  onToggleMute: (id: string) => void,
  onRemoveParticipant: (sessionId: string, staffId: string) => void
}> = ({ chats, staff, onToggleArchive, onToggleMute, onRemoveParticipant }) => {
  const [filter, setFilter] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const navigate = useNavigate();

  const filteredChats = chats.filter(c => filter === 'ACTIVE' ? !c.isArchived : c.isArchived);

  return (
    <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden">
      <div className="p-6 border-b border-dark-700 flex justify-between items-center">
         <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <MessageSquare className="text-gold-500" /> Chat Management
            </h2>
            <p className="text-gray-400 text-sm mt-1">Oversee all customer conversations</p>
         </div>
         <div className="flex bg-dark-900 rounded-lg p-1">
            <button onClick={() => setFilter('ACTIVE')} className={`px-4 py-2 rounded text-sm font-bold transition-colors ${filter === 'ACTIVE' ? 'bg-gold-500 text-black' : 'text-gray-400 hover:text-white'}`}>Active</button>
            <button onClick={() => setFilter('ARCHIVED')} className={`px-4 py-2 rounded text-sm font-bold transition-colors ${filter === 'ARCHIVED' ? 'bg-gold-500 text-black' : 'text-gray-400 hover:text-white'}`}>Archived</button>
         </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-dark-700 text-gray-400 uppercase">
             <tr>
               <th className="p-4">Customer</th>
               <th className="p-4">Last Active</th>
               <th className="p-4">Staff Involved</th>
               <th className="p-4">Status</th>
               <th className="p-4 text-right">Actions</th>
             </tr>
          </thead>
          <tbody className="divide-y divide-dark-700 text-gray-300">
             {filteredChats.length === 0 && (
               <tr><td colSpan={5} className="p-8 text-center text-gray-500">No {filter.toLowerCase()} chats found.</td></tr>
             )}
             {filteredChats.map(chat => (
               <tr key={chat.id} className="hover:bg-dark-700/50">
                  <td className="p-4">
                     <p className="font-bold text-white">{chat.customerName}</p>
                     <p className="text-xs text-gray-500 truncate max-w-[200px]">{chat.lastMessage}</p>
                  </td>
                  <td className="p-4 text-gray-400">
                     {new Date(chat.lastMessageAt).toLocaleString()}
                  </td>
                  <td className="p-4">
                     <div className="flex flex-wrap gap-1">
                        {chat.participantIds.map(pid => {
                           const member = staff.find(s => s.id === pid);
                           if (!member) return null;
                           return (
                             <div key={pid} className="flex items-center gap-1 bg-dark-900 border border-dark-600 px-2 py-1 rounded text-xs">
                                <span className="text-white">{member.name}</span>
                                <button onClick={() => onRemoveParticipant(chat.id, pid)} className="text-red-400 hover:text-white"><X size={10}/></button>
                             </div>
                           )
                        })}
                        {chat.participantIds.filter(id => staff.some(s => s.id === id)).length === 0 && <span className="text-gray-500 text-xs italic">No staff assigned</span>}
                     </div>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                       {chat.isMuted && <span className="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs flex items-center gap-1"><BellOff size={10}/> Muted</span>}
                       {chat.isArchived && <span className="bg-yellow-900/50 text-yellow-500 px-2 py-1 rounded text-xs flex items-center gap-1"><Archive size={10}/> Archived</span>}
                       {!chat.isMuted && !chat.isArchived && <span className="bg-green-900/30 text-green-400 px-2 py-1 rounded text-xs">Active</span>}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                     <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => navigate('/chat', { state: { sessionId: chat.id } })}
                          className="p-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white rounded transition-colors" title="View History"
                        >
                           <Eye size={16}/>
                        </button>
                        <button 
                          onClick={() => onToggleMute(chat.id)}
                          className={`p-2 rounded transition-colors ${chat.isMuted ? 'bg-gold-500 text-black' : 'bg-dark-900 text-gray-400 hover:text-white'}`}
                          title={chat.isMuted ? "Unmute" : "Mute"}
                        >
                           {chat.isMuted ? <Bell size={16}/> : <BellOff size={16}/>}
                        </button>
                        <button 
                          onClick={() => onToggleArchive(chat.id)}
                          className={`p-2 rounded transition-colors ${chat.isArchived ? 'bg-green-600 text-white' : 'bg-dark-900 text-gray-400 hover:text-white'}`}
                          title={chat.isArchived ? "Unarchive" : "Archive"}
                        >
                           <Archive size={16}/>
                        </button>
                     </div>
                  </td>
               </tr>
             ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- Brand Owner Dashboard ---
const BrandOwnerDashboard: React.FC<{
  user: UserProfile,
  brands: Brand[],
  shops: Shop[],
  onAddShop: (shop: Shop, admin: UserProfile) => void,
  onLoginAsManager: (shopId: string) => void
}> = ({ user, brands, shops, onAddShop, onLoginAsManager }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBranch, setNewBranch] = useState({ name: '', adminEmail: '', phone: '', address: '' });

  const myBrand = brands.find(b => b.id === user.brandId);
  const myShops = shops.filter(s => s.brandId === user.brandId);
  
  if (!myBrand) return <div className="p-8 text-white">Brand not found.</div>;

  const totalRevenue = myShops.length * 50000; // Mock data aggregator
  const totalBranches = myShops.length;
  const canAddBranch = totalBranches < myBrand.maxBranches;

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    const shopId = 'shop-' + Math.random().toString(36).substr(2,5);
    const shop: Shop = {
      id: shopId,
      brandId: myBrand.id,
      name: newBranch.name,
      adminEmail: newBranch.adminEmail,
      phone: newBranch.phone,
      address: newBranch.address,
      status: 'ACTIVE'
    };
    const admin: UserProfile = {
      id: 'adm-' + Math.random().toString(36).substr(2,5),
      brandId: myBrand.id,
      shopId: shopId,
      name: `${newBranch.name} Manager`,
      email: newBranch.adminEmail,
      phone: newBranch.phone,
      role: UserRole.ADMIN,
      joinedDate: new Date().toISOString()
    };
    onAddShop(shop, admin);
    setShowAddModal(false);
  };

  return (
    <div className="p-8">
       <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Briefcase className="text-gold-500" size={32}/> {myBrand.name} <span className="text-sm font-normal text-gray-400 bg-dark-700 px-2 py-1 rounded">HQ Console</span>
          </h1>
          <p className="text-gray-400">Managing {totalBranches} active branches</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)} 
          disabled={!canAddBranch}
          className="bg-gold-500 text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-gold-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Store size={20}/> {canAddBranch ? 'Launch New Branch' : 'Branch Limit Reached'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
          <p className="text-gray-400 text-sm">Total Revenue (All Branches)</p>
          <p className="text-3xl font-bold text-green-400 mt-2">Rs. {totalRevenue.toLocaleString()}</p>
        </div>
        <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
           <p className="text-gray-400 text-sm">Branch Capacity</p>
           <p className="text-3xl font-bold text-white mt-2">{totalBranches} / {myBrand.maxBranches}</p>
        </div>
        <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
           <p className="text-gray-400 text-sm">Brand Health</p>
           <p className="text-3xl font-bold text-gold-500 mt-2">Excellent</p>
        </div>
      </div>

      <h2 className="text-xl font-bold text-white mb-4">Your Branches</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {myShops.map(shop => (
           <div key={shop.id} className="bg-dark-800 border border-dark-700 rounded-xl p-6 hover:border-gold-500/50 transition-colors">
              <div className="flex justify-between items-start mb-4">
                 <div>
                    <h3 className="text-lg font-bold text-white">{shop.name}</h3>
                    <p className="text-gray-400 text-sm flex items-center gap-1"><MapPin size={12}/> {shop.address || 'No Address'}</p>
                 </div>
                 <span className={`px-2 py-1 rounded text-xs font-bold ${shop.status === 'ACTIVE' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                    {shop.status}
                 </span>
              </div>
              <div className="space-y-2 mb-6">
                 <div className="flex justify-between text-sm text-gray-400"><span>Manager:</span> <span className="text-white">{shop.adminEmail}</span></div>
                 <div className="flex justify-between text-sm text-gray-400"><span>Contact:</span> <span className="text-white">{shop.phone}</span></div>
              </div>
              <button 
                onClick={() => onLoginAsManager(shop.id)}
                className="w-full bg-dark-700 hover:bg-dark-600 text-white py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2"
              >
                 <LogOut size={16}/> Login as Manager
              </button>
           </div>
         ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-dark-800 p-8 rounded-2xl border border-gold-500/30 w-full max-w-md">
            <h2 className="text-2xl font-bold text-white mb-6">Open New Branch</h2>
            <form onSubmit={handleCreateBranch} className="space-y-4">
              <input placeholder="Branch Name" value={newBranch.name} onChange={e => setNewBranch({...newBranch, name: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              <input placeholder="Location/Address" value={newBranch.address} onChange={e => setNewBranch({...newBranch, address: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              <input type="email" placeholder="Manager Email" value={newBranch.adminEmail} onChange={e => setNewBranch({...newBranch, adminEmail: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              <input type="tel" placeholder="Phone" value={newBranch.phone} onChange={e => setNewBranch({...newBranch, phone: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              <div className="flex gap-4 mt-6">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-dark-700 text-white py-3 rounded-xl">Cancel</button>
                <button type="submit" className="flex-1 bg-gold-500 text-black font-bold py-3 rounded-xl">Create Branch</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Super Admin Components ---

const SuperAdminDashboard: React.FC<{ 
  brands: Brand[], 
  onAddBrand: (brand: Brand, owner: UserProfile) => void,
  onUpdateBrandStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') => void,
}> = ({ brands, onAddBrand, onUpdateBrandStatus }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBrand, setNewBrand] = useState({ name: '', ownerEmail: '', maxBranches: 3 });

  const activeBrands = brands.filter(s => s.status === 'ACTIVE').length;
  const totalRevenue = brands.length * 10000; // Mock platform revenue

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const brandId = 'brand-' + Math.random().toString(36).substr(2, 5);
    const brand: Brand = {
      id: brandId,
      ...newBrand,
      status: 'ACTIVE',
      joinedDate: new Date().toISOString(),
      logoUrl: `https://ui-avatars.com/api/?name=${newBrand.name.replace(' ', '+')}&background=random`
    };
    const owner: UserProfile = {
      id: 'bo-' + Math.random().toString(36).substr(2, 5),
      brandId: brandId,
      name: `${newBrand.name} Owner`,
      email: newBrand.ownerEmail,
      phone: '0000',
      role: UserRole.BRAND_OWNER,
      joinedDate: new Date().toISOString()
    };
    onAddBrand(brand, owner);
    setShowAddModal(false);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Shield className="text-gold-500" size={32}/> Super Admin Console
          </h1>
          <p className="text-gray-400">Manage Client Brands & Subscriptions</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="bg-gold-500 text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-gold-600">
          <Plus size={20}/> Onboard New Brand
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
          <p className="text-gray-400 text-sm">Total Brands</p>
          <p className="text-3xl font-bold text-white mt-2">{brands.length}</p>
        </div>
        <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
          <p className="text-gray-400 text-sm">Active Subscriptions</p>
          <p className="text-3xl font-bold text-green-400 mt-2">{activeBrands}</p>
        </div>
        <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
          <p className="text-gray-400 text-sm">Platform Revenue (MRR)</p>
          <p className="text-3xl font-bold text-gold-500 mt-2">Rs. {totalRevenue.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-dark-700 text-gray-400 text-sm uppercase">
            <tr>
              <th className="p-4">Brand Name</th>
              <th className="p-4">Owner Email</th>
              <th className="p-4">Branch Limit</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-700 text-gray-300">
            {brands.map(brand => (
              <tr key={brand.id} className="hover:bg-dark-700/50">
                <td className="p-4 flex items-center gap-3">
                   <img src={brand.logoUrl} className="w-10 h-10 rounded-full" />
                   <span className="font-bold text-white">{brand.name}</span>
                </td>
                <td className="p-4">{brand.ownerEmail}</td>
                <td className="p-4">{brand.maxBranches}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${brand.status === 'ACTIVE' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                    {brand.status}
                  </span>
                </td>
                <td className="p-4 flex gap-2">
                  <button 
                    onClick={() => onUpdateBrandStatus(brand.id, brand.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
                    className={`px-3 py-1 rounded text-sm ${brand.status === 'ACTIVE' ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50' : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'}`}
                  >
                     {brand.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-dark-800 p-8 rounded-2xl border border-gold-500/30 w-full max-w-md">
            <h2 className="text-2xl font-bold text-white mb-6">Add New Client Brand</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <input placeholder="Brand Name" value={newBrand.name} onChange={e => setNewBrand({...newBrand, name: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              <input type="email" placeholder="Owner Email" value={newBrand.ownerEmail} onChange={e => setNewBrand({...newBrand, ownerEmail: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              <div>
                <label className="text-sm text-gray-400">Max Branches Allowed</label>
                <input type="number" min="1" value={newBrand.maxBranches} onChange={e => setNewBrand({...newBrand, maxBranches: Number(e.target.value)})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
              </div>
              <div className="flex gap-4 mt-6">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-dark-700 text-white py-3 rounded-xl">Cancel</button>
                <button type="submit" className="flex-1 bg-gold-500 text-black font-bold py-3 rounded-xl">Create Brand</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Auth Components ---

const SignupPage: React.FC<{ onSignup: (customer: Customer) => void }> = ({ onSignup }) => {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newCustomer: Customer = {
      id: `c-${Date.now()}`,
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
      role: UserRole.CUSTOMER,
      joinedDate: new Date().toISOString(),
      loyaltyPoints: 0
    };
    onSignup(newCustomer);
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900 p-4">
      <div className="bg-dark-800 p-8 rounded-2xl border border-gold-500/30 w-full max-w-md">
        <h2 className="text-2xl font-bold text-white mb-6">Create Account</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input placeholder="Full Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
          <input type="email" placeholder="Email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
          <input type="tel" placeholder="Phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
          <input type="password" placeholder="Password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white" required />
          <button type="submit" className="w-full bg-gold-500 text-black font-bold py-3 rounded-xl mt-4">Sign Up</button>
        </form>
        <Link to="/login" className="block text-center text-gold-500 mt-4 text-sm">Already have an account? Login</Link>
      </div>
    </div>
  );
};

const CustomerDashboard: React.FC<{
  shop: Shop,
  staff: Staff[],
  reviews: Review[],
  services: Service[],
  onAddReview: (rating: number, comment: string) => void
}> = ({ shop, staff, reviews, services, onAddReview }) => {
  const [showReviewModal, setShowReviewModal] = useState(false);
  
  return (
    <div className="space-y-8">
      <div className="relative h-64 rounded-2xl overflow-hidden bg-gray-800">
        <img src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80" className="w-full h-full object-cover opacity-50" />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-4xl font-bold text-white mb-2">{shop.name}</h1>
          <p className="text-xl text-gray-300 flex items-center gap-2"><MapPin size={20}/> {shop.address}</p>
          <div className="mt-4 flex gap-4">
             <Link to={`/book/${shop.id}`} className="bg-gold-500 text-black px-8 py-3 rounded-xl font-bold hover:bg-gold-600">Book Now</Link>
             <button onClick={() => setShowReviewModal(true)} className="bg-dark-800/80 text-white px-8 py-3 rounded-xl font-bold backdrop-blur-sm hover:bg-dark-800">Write Review</button>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-white mb-4">Our Top Stylists</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {staff.map(s => (
            <div key={s.id} className="bg-dark-800 p-4 rounded-xl border border-dark-700">
              <div className="flex items-center gap-4">
                <img src={s.imageUrl} className="w-16 h-16 rounded-full object-cover" />
                <div>
                  <h3 className="font-bold text-white">{s.name}</h3>
                  <p className="text-gold-500 text-sm">{s.jobTitle}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ReviewModal isOpen={showReviewModal} onClose={() => setShowReviewModal(false)} onSubmit={onAddReview} />
    </div>
  );
};

const BookingPageWrapper: React.FC<{
  user: UserProfile | null,
  services: Service[],
  packages: Package[],
  staff: Staff[],
  appointments: Appointment[],
  settings: GlobalSettings[],
  shops: Shop[],
  addAppointment: (apt: Appointment, chatMsg?: string) => void
}> = ({ user, services, packages, staff, appointments, settings, shops, addAppointment }) => {
  const { shopId } = useParams<{ shopId: string }>();
  const [selectedService, setSelectedService] = useState<string[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  
  const shopServices = services.filter(s => s.shopId === shopId);
  const shopStaff = staff.filter(s => s.shopId === shopId);

  const handleBook = () => {
    if (!user) return alert("Please login first");
    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      shopId: shopId!,
      customerId: user.id,
      customerName: user.name,
      customerPhone: user.phone,
      serviceIds: selectedService,
      totalPrice: shopServices.filter(s => selectedService.includes(s.id)).reduce((a, b) => a + b.price, 0),
      discountApplied: 0,
      paymentMode: 'ONSITE',
      amountPaid: 0,
      staffId: selectedStaff,
      date: selectedDate,
      time: selectedTime,
      status: 'PENDING'
    };
    addAppointment(newApt, `New booking for ${selectedDate} at ${selectedTime}`);
  };

  return (
    <div className="max-w-4xl mx-auto bg-dark-800 p-8 rounded-2xl border border-dark-700">
      <h2 className="text-2xl font-bold text-white mb-6">Book Appointment</h2>
      
      <div className="space-y-6">
        <div>
          <h3 className="text-lg text-gold-500 font-bold mb-3">1. Select Services</h3>
          <div className="grid grid-cols-2 gap-3">
            {shopServices.map(s => (
              <div 
                key={s.id} 
                onClick={() => setSelectedService(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id])}
                className={`p-4 rounded-xl border cursor-pointer ${selectedService.includes(s.id) ? 'border-gold-500 bg-gold-500/10' : 'border-dark-600 bg-dark-900'}`}
              >
                <div className="flex justify-between font-bold text-white">
                  <span>{s.name}</span>
                  <span>{s.price}</span>
                </div>
                <div className="text-gray-400 text-xs">{s.duration} min</div>
              </div>
            ))}
          </div>
        </div>

        <div>
           <h3 className="text-lg text-gold-500 font-bold mb-3">2. Select Stylist</h3>
           <div className="flex gap-4 overflow-x-auto pb-2">
             {shopStaff.map(s => (
               <div 
                 key={s.id}
                 onClick={() => setSelectedStaff(s.id)}
                 className={`flex-shrink-0 w-32 p-3 rounded-xl border cursor-pointer text-center ${selectedStaff === s.id ? 'border-gold-500 bg-gold-500/10' : 'border-dark-600 bg-dark-900'}`}
               >
                 <img src={s.imageUrl} className="w-16 h-16 rounded-full mx-auto mb-2 object-cover"/>
                 <p className="text-white text-sm font-bold truncate">{s.name}</p>
               </div>
             ))}
           </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg text-gold-500 font-bold mb-3">3. Date</h3>
            <input type="date" className="w-full bg-dark-900 border border-dark-600 rounded-xl p-3 text-white" onChange={e => setSelectedDate(e.target.value)} />
          </div>
          <div>
            <h3 className="text-lg text-gold-500 font-bold mb-3">4. Time</h3>
            <select className="w-full bg-dark-900 border border-dark-600 rounded-xl p-3 text-white" onChange={e => setSelectedTime(e.target.value)}>
               <option value="">Select Time</option>
               {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <button 
          onClick={handleBook}
          disabled={!selectedDate || !selectedTime || !selectedStaff || selectedService.length === 0}
          className="w-full bg-gold-500 text-black font-bold py-4 rounded-xl text-lg hover:bg-gold-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Confirm Booking
        </button>
      </div>
    </div>
  );
};

const StaffPortal: React.FC<{ user: Staff, appointments: Appointment[], attendanceHistory: AttendanceRecord[] }> = ({ user, appointments, attendanceHistory }) => {
  const myApts = appointments.filter(a => a.staffId === user.id);
  
  return (
    <div className="p-4 space-y-6">
      <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
        <h2 className="text-2xl font-bold text-white mb-2">Welcome, {user.name}</h2>
        <div className="flex gap-4 text-sm text-gray-400">
           <span>Total Earnings: <span className="text-green-400">{user.totalEarnings}</span></span>
           <span>Status: <span className={user.status === 'ONLINE' ? 'text-green-400' : 'text-red-400'}>{user.status}</span></span>
        </div>
      </div>

      <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
        <h3 className="text-lg font-bold text-white mb-4">My Schedule</h3>
        <div className="space-y-3">
          {myApts.map(apt => (
            <div key={apt.id} className="bg-dark-900 p-4 rounded-lg flex justify-between items-center">
               <div>
                  <p className="font-bold text-white">{apt.customerName}</p>
                  <p className="text-sm text-gray-400">{apt.date} at {apt.time}</p>
               </div>
               <span className="px-3 py-1 rounded-full bg-blue-900/30 text-blue-400 text-xs">{apt.status}</span>
            </div>
          ))}
          {myApts.length === 0 && <p className="text-gray-500">No appointments assigned.</p>}
        </div>
      </div>
    </div>
  );
};

const AdminDashboard: React.FC<{
  user: UserProfile,
  customers: Customer[],
  reviews: Review[],
  settings: GlobalSettings[],
  updateSettings: (s: GlobalSettings) => void,
  staff: Staff[],
  inventory: InventoryItem[],
  appointments: Appointment[],
  updateStaff: (s: Staff) => void
}> = ({ user, customers, reviews, settings, updateSettings, staff, inventory, appointments }) => {
  const [insights, setInsights] = useState<string>('');
  
  useEffect(() => {
    const fetchInsights = async () => {
      if (staff.length > 0) {
        const res = await getBusinessInsights(appointments, inventory, staff);
        setInsights(res);
      }
    };
    fetchInsights();
  }, [appointments, inventory, staff]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Dashboard</h1>
      
      {insights && (
        <div className="bg-gradient-to-r from-purple-900/40 to-blue-900/40 p-6 rounded-xl border border-purple-500/30">
          <h3 className="flex items-center gap-2 text-purple-300 font-bold mb-2"><Sparkles size={20}/> AI Business Insights</h3>
          <p className="text-gray-300 whitespace-pre-line text-sm leading-relaxed">{insights}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
           <p className="text-gray-400">Total Revenue</p>
           <p className="text-3xl font-bold text-white mt-2">
             {appointments.reduce((acc, curr) => acc + (curr.amountPaid || 0), 0)}
           </p>
         </div>
         <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
           <p className="text-gray-400">Active Staff</p>
           <p className="text-3xl font-bold text-white mt-2">{staff.filter(s => s.status === 'ONLINE').length}</p>
         </div>
         <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
           <p className="text-gray-400">Appointments Today</p>
           <p className="text-3xl font-bold text-white mt-2">
             {appointments.filter(a => a.date === new Date().toISOString().split('T')[0]).length}
           </p>
         </div>
      </div>
    </div>
  );
};

const StaffManager: React.FC<{
  staff: Staff[],
  onAddStaff: (s: Staff) => void,
  onUpdateStaff: (s: Staff) => void,
  onDeleteStaff: (id: string) => void,
  onMarkAttendance: (id: string, isCheckIn: boolean) => void
}> = ({ staff, onAddStaff, onMarkAttendance }) => {
  const [isAdding, setIsAdding] = useState(false);
  // Simplified adding
  const handleAdd = () => {
    onAddStaff({
      id: `st-${Date.now()}`,
      shopId: staff[0]?.shopId || 'shop1',
      name: 'New Staff',
      email: `staff${Date.now()}@test.com`,
      phone: '0000',
      role: UserRole.STAFF,
      joinedDate: new Date().toISOString(),
      jobTitle: 'Barber',
      imageUrl: 'https://ui-avatars.com/api/?name=New+Staff',
      specialties: [],
      rating: 5,
      totalEarnings: 0,
      baseSalary: 20000,
      commissionRate: 0.1,
      status: 'OFFLINE'
    });
    setIsAdding(false);
  };

  return (
    <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
      <div className="flex justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Staff Management</h2>
        <button onClick={handleAdd} className="bg-gold-500 text-black px-4 py-2 rounded-lg font-bold">Add Staff</button>
      </div>
      <table className="w-full text-left text-sm text-gray-300">
        <thead className="text-gray-500 uppercase">
          <tr>
            <th className="p-3">Name</th>
            <th className="p-3">Role</th>
            <th className="p-3">Status</th>
            <th className="p-3">Earnings</th>
            <th className="p-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {staff.map(s => (
            <tr key={s.id} className="border-t border-dark-700">
              <td className="p-3 font-bold">{s.name}</td>
              <td className="p-3">{s.jobTitle}</td>
              <td className="p-3">
                 <span className={`px-2 py-1 rounded text-xs ${s.status === 'ONLINE' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>{s.status}</span>
              </td>
              <td className="p-3">{s.totalEarnings}</td>
              <td className="p-3 text-right">
                <button onClick={() => onMarkAttendance(s.id, s.status === 'OFFLINE')} className="text-blue-400 hover:text-white mr-2">
                  {s.status === 'OFFLINE' ? 'Check In' : 'Check Out'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const AppointmentManager: React.FC<{ appointments: Appointment[], onUpdateStatus: (id: string, status: any) => void }> = ({ appointments, onUpdateStatus }) => {
  return (
    <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
       <h2 className="text-xl font-bold text-white mb-6">Appointments</h2>
       <div className="space-y-4">
         {appointments.map(apt => (
           <div key={apt.id} className="bg-dark-900 p-4 rounded-xl flex justify-between items-center">
              <div>
                <p className="font-bold text-white">{apt.customerName}</p>
                <p className="text-sm text-gray-400">{apt.date} at {apt.time}</p>
                <p className="text-xs text-gold-500 mt-1">Total: {apt.totalPrice}</p>
              </div>
              <div className="flex gap-2">
                {apt.status === 'PENDING' && (
                  <button onClick={() => onUpdateStatus(apt.id, 'CONFIRMED')} className="bg-green-600 text-white px-3 py-1 rounded text-xs">Confirm</button>
                )}
                {apt.status === 'CONFIRMED' && (
                  <button onClick={() => onUpdateStatus(apt.id, 'COMPLETED')} className="bg-blue-600 text-white px-3 py-1 rounded text-xs">Complete</button>
                )}
                <span className="text-gray-500 text-xs self-center px-2">{apt.status}</span>
              </div>
           </div>
         ))}
         {appointments.length === 0 && <p className="text-gray-500">No appointments found.</p>}
       </div>
    </div>
  );
};

const InventoryManager: React.FC<{ inventory: InventoryItem[], onAdd: any, onUpdate: any, onDelete: any }> = ({ inventory }) => {
  return (
    <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
      <h2 className="text-xl font-bold text-white mb-6">Inventory</h2>
      <div className="space-y-2">
        {inventory.map(item => (
          <div key={item.id} className="flex justify-between p-3 bg-dark-900 rounded-lg">
             <span className="text-white">{item.name}</span>
             <span className={item.stock < item.threshold ? 'text-red-400' : 'text-green-400'}>{item.stock} {item.unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const PackageManager: React.FC<{ packages: Package[], onAdd: any, onDelete: any }> = ({ packages }) => {
  return (
    <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
      <h2 className="text-xl font-bold text-white mb-6">Packages</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {packages.map(pkg => (
          <div key={pkg.id} className="bg-dark-900 p-4 rounded-xl border border-dark-600">
             <h3 className="font-bold text-gold-500">{pkg.name}</h3>
             <p className="text-sm text-gray-300 mb-2">{pkg.description}</p>
             <p className="font-bold text-white">{pkg.price}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

const CustomerCRM: React.FC<{ customers: Customer[], appointments: Appointment[] }> = ({ customers }) => {
  return (
    <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
      <h2 className="text-xl font-bold text-white mb-6">Customer Database</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-300">
          <thead className="text-gray-500 uppercase"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Points</th></tr></thead>
          <tbody>
            {customers.map(c => (
              <tr key={c.id} className="border-t border-dark-700">
                <td className="p-3 font-bold text-white">{c.name}</td>
                <td className="p-3">{c.email}</td>
                <td className="p-3 text-gold-500 font-bold">{c.loyaltyPoints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const LoginPage: React.FC<{ 
  onLogin: (user: UserProfile) => void, 
  staff: Staff[], 
  customers: Customer[], 
  admins: UserProfile[] 
}> = ({ onLogin, staff, customers, admins }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.CUSTOMER);
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Super Admin Check
    if (role === UserRole.SUPER_ADMIN && email === SUPER_ADMIN_EMAIL) {
      onLogin(MOCK_ADMINS[0]); // Hardcoded Super Admin
      navigate('/super-admin');
      return;
    }

    if (role === UserRole.BRAND_OWNER) {
      const owner = admins.find(a => a.email === email && a.role === UserRole.BRAND_OWNER);
      if (owner) {
        onLogin(owner);
        navigate('/brand-owner');
      } else alert('Brand Owner not found');
    } else if (role === UserRole.ADMIN) {
      const admin = admins.find(a => a.email === email && a.role === UserRole.ADMIN);
      if (admin) {
        onLogin(admin);
        navigate('/admin');
      } else alert('Branch Manager not found');
    } else if (role === UserRole.STAFF) {
      const s = staff.find(s => s.email === email);
      if (s) {
        onLogin(s);
        navigate('/staff');
      } else alert('Staff not found');
    } else {
      const c = customers.find(c => c.email === email);
      if (c) {
        onLogin(c);
        // FORCE CUSTOMER TO DEFAULT SHOP
        navigate('/home'); 
      } else alert('Customer not found');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900 p-4">
      <div className="bg-dark-800 p-8 rounded-2xl border border-gold-500/30 w-full max-w-md shadow-2xl">
        <div className="text-center mb-8">
          <Scissors className="text-gold-500 mx-auto w-12 h-12 mb-2" />
          <h1 className="text-3xl font-bold text-white">BarberFlow Pro</h1>
          <p className="text-gray-400">Sign in to your account</p>
        </div>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-gray-400 text-sm">Select Role</label>
            <div className="flex bg-dark-900 rounded-lg p-1 mt-1 flex-wrap gap-1">
              {[UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN, UserRole.BRAND_OWNER, UserRole.SUPER_ADMIN].map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex-1 py-2 text-[10px] font-bold rounded capitalize transition-all whitespace-nowrap px-1 ${role === r ? 'bg-gold-500 text-black' : 'text-gray-500'}`}
                >
                  {r.replace('_', ' ').toLowerCase()}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Email Address</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white mt-1 focus:border-gold-500 outline-none" placeholder="Enter email..." required />
          </div>
          <button type="submit" className="w-full bg-gold-500 hover:bg-gold-600 text-black font-bold py-3 rounded-xl transition-transform active:scale-95">
            Login Now
          </button>
        </form>
        <div className="mt-4 text-center text-xs text-gray-600 space-y-1">
           <p>Super Admin: {SUPER_ADMIN_EMAIL}</p>
           <p>Brand Owner: owner@elite.com</p>
           <p>Branch Manager: manager1@elite.com</p>
           <p>Staff: ahmed@elite.com</p>
           <p>Customer: sameer@test.com</p>
        </div>
      </div>
    </div>
  );
};

// --- App Container ---

const Layout: React.FC<{ children: React.ReactNode, user: UserProfile | null, onLogout: () => void }> = ({ children, user, onLogout }) => {
  const location = useLocation();

  if (!user) return <>{children}</>;

  const loyaltyPoints = user.role === UserRole.CUSTOMER ? (user as Customer).loyaltyPoints : 0;
  const currentShopId = user.shopId || DEFAULT_SHOP_ID;

  return (
    <div className="flex h-screen bg-dark-900 text-gray-100 overflow-hidden">
      <aside className="w-64 bg-dark-800 border-r border-dark-700 flex flex-col hidden md:flex">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-gold-500 p-2 rounded-lg text-black">
            <Scissors size={24} />
          </div>
          <h1 className="text-xl font-bold text-gold-500 tracking-wider">
             {user.role === UserRole.SUPER_ADMIN ? 'Platform' : 'BarberFlow'}
          </h1>
        </div>
        
        <div className="px-6 mb-2">
           <LiveClock />
        </div>
        
        <nav className="flex-1 px-4 space-y-2">
          {user.role === UserRole.SUPER_ADMIN && (
             <Link to="/super-admin" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-dark-700 text-white font-semibold">
               <Shield size={20} /> Super Admin
             </Link>
          )}

          {user.role === UserRole.BRAND_OWNER && (
             <Link to="/brand-owner" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-dark-700 text-white font-semibold">
               <Briefcase size={20} /> My Brands
             </Link>
          )}

          {user.role === UserRole.CUSTOMER && (
            <>
               <div className="px-4 py-2 mb-2 bg-gradient-to-r from-gold-600/20 to-gold-500/10 rounded-xl border border-gold-500/30">
                 <p className="text-xs text-gold-500 font-bold uppercase tracking-wider mb-1">Loyalty Balance</p>
                 <p className="text-2xl font-bold text-white">{loyaltyPoints} <span className="text-sm text-gray-400">Pts</span></p>
               </div>
               <Link to="/home" className={`flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-dark-700 text-gray-300 ${location.pathname === '/home' ? 'bg-gold-500 text-black font-bold' : ''}`}>
                 <Home size={20} /> Dashboard
               </Link>
               <Link to={`/book/${currentShopId}`} className={`flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-dark-700 text-gray-300 ${location.pathname.includes('/book') ? 'bg-gold-500 text-black font-bold' : ''}`}>
                 <Calendar size={20} /> Book Now
               </Link>
               <Link to="/chat" className={`flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-dark-700 text-gray-300 ${location.pathname === '/chat' ? 'bg-gold-500 text-black font-bold' : ''}`}>
                 <MessageSquare size={20} /> Chat Support
               </Link>
            </>
          )}

          {user.role === UserRole.STAFF && (
            <>
              <Link to="/staff" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/staff' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}>
                 <Home size={20} /> My Dashboard
              </Link>
              <Link to="/chat" className={`flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-dark-700 text-gray-300 ${location.pathname === '/chat' ? 'bg-gold-500 text-black font-bold' : ''}`}>
                 <MessageSquare size={20} /> Messages
              </Link>
            </>
          )}
          
          {user.role === UserRole.ADMIN && (
            <>
              <Link to="/admin" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><TrendingUp size={20} /> Dashboard</Link>
              <Link to="/admin/chats" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin/chats' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><MessageSquare size={20} /> Chat Control</Link>
              <Link to="/admin/appointments" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin/appointments' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><CalendarCheck size={20} /> Bookings</Link>
              <Link to="/admin/staff" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin/staff' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><Users size={20} /> Staff & HR</Link>
              <Link to="/admin/inventory" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin/inventory' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><PackageIcon size={20} /> Inventory</Link>
              <Link to="/admin/packages" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin/packages' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><Tag size={20} /> Offers</Link>
              <Link to="/admin/crm" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/admin/crm' ? 'bg-gold-500 text-black font-bold' : 'hover:bg-dark-700 text-gray-300'}`}><UserCheck size={20} /> Customers</Link>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-dark-700">
           <div className="flex items-center gap-3 mb-4 px-2">
             <div className="w-8 h-8 rounded-full bg-gold-500 flex items-center justify-center text-black font-bold">{user.name[0]}</div>
             <div>
               <p className="text-sm font-bold text-white">{user.name}</p>
               <p className="text-xs text-gray-500 capitalize">{user.role.replace('_', ' ')}</p>
             </div>
           </div>
           <button onClick={onLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 w-full px-2 py-2">
             <LogOut size={16} /> Logout
           </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-dark-900 p-4 md:p-8 relative">
        {children}
      </main>
    </div>
  );
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  
  const [brands, setBrands] = useState<Brand[]>(MOCK_BRANDS);
  const [shops, setShops] = useState<Shop[]>(MOCK_SHOPS);
  const [admins, setAdmins] = useState<UserProfile[]>(MOCK_ADMINS);
  
  const [staff, setStaff] = useState<Staff[]>(MOCK_STAFF);
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [appointments, setAppointments] = useState<Appointment[]>(MOCK_APPOINTMENTS);
  const [inventory, setInventory] = useState<InventoryItem[]>(MOCK_INVENTORY);
  const [packages, setPackages] = useState<Package[]>(MOCK_PACKAGES);
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS);
  const [settings, setSettings] = useState<GlobalSettings[]>(INITIAL_SETTINGS);
  
  const [chats, setChats] = useState<ChatSession[]>(MOCK_CHATS);
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);

  const handleLogin = (user: UserProfile) => {
    // FORCE SINGLE SHOP CONTEXT for Customers
    if (user.role === UserRole.CUSTOMER) {
      setCurrentUser({ ...user, shopId: DEFAULT_SHOP_ID });
    } else {
      setCurrentUser(user);
    }
  };
  const handleLogout = () => setCurrentUser(null);

  // BRAND MANAGEMENT
  const handleAddBrand = (newBrand: Brand, newOwner: UserProfile) => {
    setBrands([...brands, newBrand]);
    setAdmins([...admins, newOwner]);
  };

  const handleAddShop = (newShop: Shop, newAdmin: UserProfile) => {
    setShops([...shops, newShop]);
    setAdmins([...admins, newAdmin]);
    // Initialize default settings for new shop
    setSettings([...settings, { shopId: newShop.id, isDiscountEnabled: true, discountPercentage: 10, adminPhone: newAdmin.phone }]);
  };

  const handleLoginAsManager = (shopId: string) => {
    const admin = admins.find(a => a.shopId === shopId && a.role === UserRole.ADMIN);
    if (admin) setCurrentUser(admin);
  };

  const updateGlobalSettings = (newSettings: GlobalSettings) => {
    setSettings(prev => prev.map(s => s.shopId === newSettings.shopId ? newSettings : s));
  };

  // Staff Helpers
  const updateStaff = (updatedStaff: Staff) => {
    setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
  };
  const addStaff = (newStaff: Staff) => setStaff([...staff, newStaff]);
  const deleteStaff = (id: string) => setStaff(prev => prev.filter(s => s.id !== id));
  const markAttendance = (id: string, isCheckIn: boolean) => {
    const now = new Date().toISOString();
    setStaff(prev => prev.map(s => s.id === id ? { ...s, status: isCheckIn ? 'ONLINE' : 'OFFLINE', lastCheckIn: isCheckIn ? now : s.lastCheckIn, lastCheckOut: !isCheckIn ? now : s.lastCheckOut } : s));
  };

  // Appointment Helpers
  const updateAppointmentStatus = (id: string, status: Appointment['status']) => {
    const apt = appointments.find(a => a.id === id);
    if (!apt) return;

    if (status === 'COMPLETED' && apt.status !== 'COMPLETED') {
      const pointsEarned = Math.floor(apt.totalPrice / 100); 
      const updatedCustomers = customers.map(c => 
        c.id === apt.customerId ? { ...c, loyaltyPoints: (c.loyaltyPoints || 0) + pointsEarned } : c
      );
      setCustomers(updatedCustomers);
      if (currentUser?.id === apt.customerId) {
        setCurrentUser({ ...currentUser, loyaltyPoints: (currentUser as Customer).loyaltyPoints + pointsEarned } as Customer);
      }
    }
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
  };

  const handleAddAppointment = (apt: Appointment, chatMsg?: string) => {
     setAppointments([...appointments, apt]);
     
     let session = chats.find(c => c.customerId === apt.customerId && c.shopId === apt.shopId);
     let sessionId = session?.id;

     if (!session) {
        sessionId = 'chat-' + Math.random().toString(36).substr(2, 5);
        const newSession: ChatSession = {
           id: sessionId,
           shopId: apt.shopId,
           customerId: apt.customerId,
           customerName: apt.customerName,
           participantIds: [apt.customerId, admins.find(a => a.shopId === apt.shopId)?.id || 'admin1'],
           lastMessage: 'Chat Started',
           lastMessageAt: new Date().toISOString(),
           unreadCount: 0
        };
        setChats(prev => [...prev, newSession]);
     }

     if (sessionId && chatMsg) {
       const msgId = 'msg-' + Math.random().toString(36).substr(2, 5);
       const newMessage: ChatMessage = {
          id: msgId,
          sessionId: sessionId,
          senderId: 'system',
          senderName: 'System',
          role: 'SYSTEM',
          content: chatMsg,
          type: 'TEXT',
          timestamp: new Date().toISOString()
       };
       setMessages(prev => [...prev, newMessage]);
       setChats(prev => prev.map(c => c.id === sessionId ? {...c, lastMessage: 'Booking Confirmed', lastMessageAt: new Date().toISOString()} : c));
     }
  };

  const handleAddReview = (rating: number, comment: string) => {
    if (!currentUser || currentUser.role !== UserRole.CUSTOMER) return;
    const newReview: Review = {
      id: Math.random().toString(36).substr(2, 9),
      shopId: currentUser.shopId || DEFAULT_SHOP_ID,
      customerId: currentUser.id,
      customerName: currentUser.name,
      rating,
      comment,
      date: new Date().toISOString().split('T')[0],
      staffId: 'general', 
      appointmentId: 'general' 
    };
    setReviews([newReview, ...reviews]);
  };

  // Chat Helpers
  const handleSendMessage = (sessionId: string, text: string) => {
    if (!currentUser) return;
    
    let actualSessionId = sessionId;
    if (sessionId === 'new_init' && currentUser.role === UserRole.CUSTOMER) {
       actualSessionId = 'chat-' + Math.random().toString(36).substr(2,5);
       const newSession: ChatSession = {
           id: actualSessionId,
           shopId: currentUser.shopId || DEFAULT_SHOP_ID,
           customerId: currentUser.id,
           customerName: currentUser.name,
           participantIds: [currentUser.id, admins.find(a => a.shopId === (currentUser.shopId || DEFAULT_SHOP_ID))?.id || 'admin1'],
           lastMessage: text,
           lastMessageAt: new Date().toISOString(),
           unreadCount: 1
       };
       setChats([...chats, newSession]);
    }

    const newMessage: ChatMessage = {
      id: 'msg-' + Math.random().toString(36).substr(2, 9),
      sessionId: actualSessionId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      role: currentUser.role as any,
      content: text,
      type: 'TEXT',
      timestamp: new Date().toISOString()
    };

    setMessages([...messages, newMessage]);
    setChats(prev => prev.map(c => c.id === actualSessionId ? { ...c, lastMessage: text, lastMessageAt: new Date().toISOString() } : c));
  };

  const handleAssignStaff = (sessionId: string, staffId: string) => {
    setChats(prev => prev.map(c => {
       if (c.id === sessionId && !c.participantIds.includes(staffId)) {
         return { ...c, participantIds: [...c.participantIds, staffId] };
       }
       return c;
    }));
    const staffName = staff.find(s => s.id === staffId)?.name;
    const newMessage: ChatMessage = {
      id: 'sys-'+Math.random(), sessionId, senderId: 'system', senderName: 'System', role: 'SYSTEM',
      content: `${staffName} joined the chat`, type: 'TEXT', timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleRemoveParticipant = (sessionId: string, staffId: string) => {
    setChats(prev => prev.map(c => {
       if (c.id === sessionId) {
         return { ...c, participantIds: c.participantIds.filter(pid => pid !== staffId) };
       }
       return c;
    }));
  };

  const toggleChatArchive = (id: string) => {
     setChats(prev => prev.map(c => c.id === id ? { ...c, isArchived: !c.isArchived } : c));
  };

  const toggleChatMute = (id: string) => {
     setChats(prev => prev.map(c => c.id === id ? { ...c, isMuted: !c.isMuted } : c));
  };

  // Inventory Helpers
  const addInventory = (item: InventoryItem) => setInventory([...inventory, item]);
  const updateInventory = (item: InventoryItem) => setInventory(prev => prev.map(i => i.id === item.id ? item : i));
  const deleteInventory = (id: string) => setInventory(prev => prev.filter(i => i.id !== id));

  // Package Helpers
  const addPackage = (p: Package) => setPackages([...packages, p]);
  const deletePackage = (id: string) => setPackages(prev => prev.filter(p => p.id !== id));

  const activeShopId = currentUser?.shopId || DEFAULT_SHOP_ID;

  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={handleLogin} staff={staff} customers={customers} admins={admins} />} />
        <Route path="/signup" element={<SignupPage onSignup={(c) => { setCustomers([...customers, c]); handleLogin(c); }} />} />
        
        <Route path="/*" element={
          <Layout user={currentUser} onLogout={handleLogout}>
             <Routes>
               {!currentUser && <Route path="*" element={<Navigate to="/login" />} />}
               
               {/* Shared Chat Route */}
               <Route path="/chat" element={
                  <ChatSystem 
                    currentUser={currentUser!}
                    chats={chats}
                    messages={messages}
                    staff={staff.filter(s => s.shopId === activeShopId)}
                    onSendMessage={handleSendMessage}
                    onAssignStaff={handleAssignStaff}
                  />
               } />

               {/* Super Admin Routes */}
               {currentUser?.role === UserRole.SUPER_ADMIN && (
                 <Route path="/super-admin" element={
                   <SuperAdminDashboard 
                      brands={brands}
                      onAddBrand={handleAddBrand}
                      onUpdateBrandStatus={(id, status) => setBrands(brands.map(b => b.id === id ? {...b, status} : b))}
                   />
                 } />
               )}

               {/* Brand Owner Routes (NEW) */}
               {currentUser?.role === UserRole.BRAND_OWNER && (
                 <Route path="/brand-owner" element={
                    <BrandOwnerDashboard 
                       user={currentUser}
                       brands={brands}
                       shops={shops}
                       onAddShop={handleAddShop}
                       onLoginAsManager={handleLoginAsManager}
                    />
                 } />
               )}

               {/* Customer Routes (SINGLE SHOP MODE) */}
               {currentUser?.role === UserRole.CUSTOMER && (
                 <>
                   <Route path="/shops" element={<Navigate to="/home" />} />
                   <Route path="/home" element={
                      <CustomerDashboard 
                         shop={shops.find(s => s.id === activeShopId)!} 
                         staff={staff.filter(s => s.shopId === activeShopId)}
                         reviews={reviews.filter(r => r.shopId === activeShopId)}
                         services={MOCK_SERVICES.filter(s => s.shopId === activeShopId)}
                         onAddReview={handleAddReview}
                       />
                   } />

                   <Route path="/book/:shopId" element={
                     <BookingPageWrapper 
                          user={currentUser} 
                          services={MOCK_SERVICES} 
                          packages={packages}
                          staff={staff} 
                          appointments={appointments} 
                          settings={settings}
                          shops={shops}
                          addAppointment={handleAddAppointment} 
                       />
                   } />
                 </>
               )}

               {/* Staff Routes */}
               {currentUser?.role === UserRole.STAFF && (
                 <Route path="/staff" element={
                   <StaffPortal 
                      user={currentUser as Staff} 
                      appointments={appointments}
                      attendanceHistory={MOCK_ATTENDANCE_HISTORY}
                   />
                 } />
               )}

               {/* Shop Admin (Branch Manager) Routes */}
               {currentUser?.role === UserRole.ADMIN && (
                 <>
                   <Route path="/admin" element={
                     <AdminDashboard 
                       user={currentUser} 
                       customers={customers} 
                       reviews={reviews} 
                       settings={settings} 
                       updateSettings={updateGlobalSettings}
                       staff={staff}
                       inventory={inventory}
                       appointments={appointments}
                       updateStaff={updateStaff}
                     />
                   } />
                   <Route path="/admin/staff" element={
                     <StaffManager 
                       staff={staff.filter(s => s.shopId === currentUser.shopId)}
                       onAddStaff={addStaff}
                       onUpdateStaff={updateStaff}
                       onDeleteStaff={deleteStaff}
                       onMarkAttendance={markAttendance}
                     />
                   } />
                   <Route path="/admin/appointments" element={
                     <AppointmentManager 
                       appointments={appointments.filter(a => a.shopId === currentUser.shopId)}
                       onUpdateStatus={updateAppointmentStatus}
                     />
                   } />
                   <Route path="/admin/chats" element={
                      <ChatManager 
                         chats={chats.filter(c => c.shopId === currentUser.shopId)}
                         staff={staff.filter(s => s.shopId === currentUser.shopId)}
                         onToggleArchive={toggleChatArchive}
                         onToggleMute={toggleChatMute}
                         onRemoveParticipant={handleRemoveParticipant}
                      />
                   } />
                   <Route path="/admin/inventory" element={
                      <InventoryManager 
                        inventory={inventory.filter(i => i.shopId === currentUser.shopId)}
                        onAdd={addInventory}
                        onUpdate={updateInventory}
                        onDelete={deleteInventory}
                      />
                   } />
                   <Route path="/admin/packages" element={
                      <PackageManager
                        packages={packages.filter(p => p.shopId === currentUser.shopId)}
                        onAdd={addPackage}
                        onDelete={deletePackage}
                      />
                   } />
                   <Route path="/admin/crm" element={
                      <CustomerCRM
                        customers={customers}
                        appointments={appointments.filter(a => a.shopId === currentUser.shopId)}
                      />
                   } />
                 </>
               )}
             </Routes>
          </Layout>
        } />
      </Routes>
    </HashRouter>
  );
};

export default App;
