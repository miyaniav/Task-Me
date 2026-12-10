import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  DollarSign,
  MapPin,
  MessageSquare,
  Send,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  ChatSender,
  PosterProfile,
  TaskItem,
  TaskOffer,
  TaskerProfileCloud,
  UserLocation,
} from '../types/marketplace';
import { calculateDistanceMiles } from '../data/marketplaceData';
import {
  subscribeToTaskMessages,
  subscribeToTaskOffers,
} from '../services/taskMeCloud';
import EscrowProgressBar from './EscrowProgressBar';

interface TaskDetailModalProps {
  task: TaskItem | null;
  userLocation: UserLocation;
  initialTab?: 'chat' | 'offers';
  currentUserUid?: string | null;
  posterProfile: PosterProfile | null;
  taskerProfile: TaskerProfileCloud | null;
  onClose: () => void;
  onSendMessage: (
    task: TaskItem,
    sender: ChatSender,
    text: string,
    proposedAmount?: number
  ) => Promise<void> | void;
  onSubmitOffer: (
    task: TaskItem,
    amount: number,
    message: string
  ) => Promise<void> | void;
  onAcceptOffer: (task: TaskItem, offer: TaskOffer) => Promise<void> | void;
  onMarkComplete: (task: TaskItem) => Promise<void> | void;
  onInspectTasker: (lookup: { uid?: string; name: string }) => void;
  onRequireTaskerLogin: () => void;
  onRequirePosterLogin: () => void;
}

export default function TaskDetailModal({
  task,
  userLocation,
  initialTab = 'chat',
  currentUserUid,
  posterProfile,
  taskerProfile,
  onClose,
  onSendMessage,
  onSubmitOffer,
  onAcceptOffer,
  onMarkComplete,
  onInspectTasker,
  onRequireTaskerLogin,
  onRequirePosterLogin,
}: TaskDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'offers'>(initialTab);
  const [chatSender, setChatSender] = useState<ChatSender>('customer');
  const [chatText, setChatText] = useState('');
  const [proposedAmount, setProposedAmount] = useState('');

  const [cloudOffers, setCloudOffers] = useState<TaskOffer[]>([]);
  const [cloudMessages, setCloudMessages] = useState<ChatMessage[]>([]);

  const [offerAmount, setOfferAmount] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, task?.id]);

  useEffect(() => {
    if (task) {
      setOfferAmount(String(task.budget));
    }
  }, [task?.id, task?.budget]);

  // Live Firestore subscriptions when viewing a cloud task
  useEffect(() => {
    if (!task || !task.isCloud) {
      setCloudOffers([]);
      setCloudMessages([]);
      return;
    }

    const unsubOffers = subscribeToTaskOffers(task.id, setCloudOffers);
    const unsubMsgs = subscribeToTaskMessages(task.id, setCloudMessages);
    return () => {
      unsubOffers();
      unsubMsgs();
    };
  }, [task?.id, task?.isCloud]);

  const displayedOffers = task?.isCloud ? cloudOffers : task?.offers ?? [];
  const displayedMessages = task?.isCloud ? cloudMessages : task?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [displayedMessages.length, activeTab]);

  if (!task) return null;

  const distMiles = calculateDistanceMiles(
    userLocation.lat,
    userLocation.lng,
    task.lat,
    task.lng
  );

  const isCloudPosterOwner = !task.isCloud || (Boolean(currentUserUid) && task.posterUid === currentUserUid);

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;

    if (task.isCloud && !currentUserUid) {
      if (chatSender === 'tasker') onRequireTaskerLogin();
      else onRequirePosterLogin();
      return;
    }

    if (task.isCloud && chatSender === 'tasker' && !taskerProfile) {
      onRequireTaskerLogin();
      return;
    }
    if (task.isCloud && chatSender === 'customer' && !posterProfile) {
      onRequirePosterLogin();
      return;
    }

    const parsedOffer = proposedAmount ? Number(proposedAmount) : undefined;
    setSubmitting(true);
    try {
      await onSendMessage(task, chatSender, trimmed, parsedOffer);
      setChatText('');
      setProposedAmount('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskerProfile) {
      onRequireTaskerLogin();
      return;
    }
    const parsedAmount = Number(offerAmount);
    const trimmedMsg = offerMessage.trim();
    if (!parsedAmount || parsedAmount < 10 || !trimmedMsg) return;

    setSubmitting(true);
    try {
      await onSubmitOffer(task, parsedAmount, trimmedMsg);
      setOfferMessage('');
      setActiveTab('offers');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSimulateReply = async () => {
    if (task.isCloud && !currentUserUid) {
      onRequireTaskerLogin();
      return;
    }
    const sampleReplies =
      chatSender === 'customer'
        ? [
            'Yes, I can be flexible on timing and bring all required tools.',
            `Would you be comfortable locking in $${Math.max(25, task.budget - 10)} in escrow today?`,
            'Sounds great—I am nearby and ready to confirm whenever you accept.',
          ]
        : [
            'Works for me! Please send over your updated offer and I will accept it into escrow.',
            'Are stairs or elevator access available at the entrance?',
            'Appreciate the quick response. Let us finalize the details here.',
          ];
    const replySender: ChatSender = chatSender === 'customer' ? 'tasker' : 'customer';
    if (task.isCloud && replySender === 'tasker' && !taskerProfile) {
      onRequireTaskerLogin();
      return;
    }
    if (task.isCloud && replySender === 'customer' && !posterProfile) {
      onRequirePosterLogin();
      return;
    }
    const picked = sampleReplies[displayedMessages.length % sampleReplies.length];
    await onSendMessage(task, replySender, picked);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-detail-title"
        className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
              <span className="font-semibold text-blue-700">{task.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {distMiles} mi away
              </span>
              <span aria-hidden="true">·</span>
              <span>{task.when}</span>
              {task.posterName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Posted by {task.posterName}</span>
                </>
              )}
            </div>
            <h3
              id="task-detail-title"
              className="text-xl font-extrabold text-slate-950 leading-snug"
            >
              {task.title}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5">{task.desc}</p>
          </div>

          <div className="flex items-start gap-4 shrink-0">
            <div className="text-right">
              <div className="text-xs text-slate-500">Task Budget</div>
              <div className="text-2xl font-extrabold text-slate-950 font-mono-num">
                ${task.budget}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close task detail"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Interactive Escrow Payment Simulation */}
          <EscrowProgressBar
            status={task.escrowStatus}
            amount={task.escrowAmount}
            assignedTasker={task.assignedTasker}
            completedAt={task.completedAt}
            onMarkComplete={
              isCloudPosterOwner ? () => void onMarkComplete(task) : undefined
            }
          />

          {/* Segmented Tabs: Negotiation Chat vs Offers */}
          <div className="flex items-center justify-between gap-4 flex-wrap border-b border-slate-200 pb-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'chat'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Negotiation Chat ({displayedMessages.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('offers')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'offers'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                Offers &amp; Make an Offer ({displayedOffers.length})
              </button>
            </div>

            {task.escrowStatus === 'pending' &&
              displayedOffers.length > 0 &&
              activeTab === 'chat' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('offers')}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  Review {displayedOffers.length}{' '}
                  {displayedOffers.length === 1 ? 'offer' : 'offers'} →
                </button>
              )}
          </div>

          {/* Tab 1: Mock Negotiation Chat */}
          {activeTab === 'chat' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">Simulate role:</span>
                  <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
                    <button
                      type="button"
                      onClick={() => setChatSender('customer')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        chatSender === 'customer'
                          ? 'bg-white text-slate-950 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      Customer (Poster)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatSender('tasker')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        chatSender === 'tasker'
                          ? 'bg-white text-slate-950 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      Tasker (
                      {taskerProfile?.displayName ||
                        task.assignedTasker ||
                        displayedOffers[0]?.taskerName ||
                        'Hassan M.'}
                      )
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleQuickSimulateReply()}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Simulate {chatSender === 'customer' ? 'Tasker' : 'Customer'} reply
                </button>
              </div>

              {/* Message Thread */}
              <div className="border border-slate-200 rounded-xl bg-white p-4 h-64 overflow-y-auto space-y-3">
                {displayedMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-sm px-4">
                    <MessageSquare className="w-7 h-7 text-slate-300 mb-2" />
                    <p className="font-medium text-slate-700">No messages yet</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Negotiate scope, timing, and pricing between Customer and Tasker below.
                    </p>
                  </div>
                ) : (
                  displayedMessages.map((msg) => {
                    const isCustomer = msg.sender === 'customer';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
                          {isCustomer ? (
                            <span className="font-semibold text-slate-700">{msg.senderName}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onInspectTasker({
                                  uid: msg.authorUid,
                                  name: msg.senderName,
                                })
                              }
                              className="font-semibold text-blue-700 hover:underline cursor-pointer"
                            >
                              {msg.senderName}
                            </button>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{msg.timestamp}</span>
                        </div>
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            isCustomer
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-900 border border-slate-200'
                          }`}
                        >
                          <p>{msg.text}</p>
                          {msg.proposedAmount && (
                            <div
                              className={`mt-2 pt-2 border-t text-xs font-semibold font-mono-num ${
                                isCustomer
                                  ? 'border-blue-500 text-blue-100'
                                  : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              Proposed price: ${msg.proposedAmount}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Composer */}
              <form onSubmit={(e) => void handleChatSubmit(e)} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={`Message as ${
                    chatSender === 'customer' ? 'Customer' : 'Tasker'
                  } (e.g. "Can you do $130 if I help carry?")`}
                  className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="10"
                    value={proposedAmount}
                    onChange={(e) => setProposedAmount(e.target.value)}
                    placeholder="Quote $"
                    aria-label="Optional proposed price"
                    className="w-24 px-3 py-2.5 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab 2: Offers List + Make an Offer Form */}
          {activeTab === 'offers' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Tasker Offers ({displayedOffers.length})
                </h4>

                {displayedOffers.length === 0 ? (
                  <div className="border border-slate-200 rounded-xl p-5 text-sm text-slate-600 bg-slate-50">
                    No offers yet. Sign in as a Tasker below to submit the first quote.
                  </div>
                ) : (
                  displayedOffers.map((offer) => {
                    const isAssigned =
                      task.escrowStatus !== 'pending' &&
                      (task.assignedTaskerUid === offer.taskerUid ||
                        task.assignedTasker === offer.taskerName);

                    return (
                      <div
                        key={offer.id}
                        className="border border-slate-200 rounded-xl p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onInspectTasker({
                                  uid: offer.taskerUid,
                                  name: offer.taskerName,
                                })
                              }
                              className="font-bold text-blue-700 hover:underline text-sm cursor-pointer"
                            >
                              {offer.taskerName}
                            </button>
                            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              {offer.taskerRating.toFixed(1)} · {offer.completedTasks} tasks ·{' '}
                              {offer.createdAt}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{offer.message}</p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-lg font-extrabold text-slate-950 font-mono-num">
                            ${offer.amount}
                          </span>

                          {task.escrowStatus === 'pending' && isCloudPosterOwner ? (
                            <button
                              type="button"
                              onClick={() => void onAcceptOffer(task, offer)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Accept &amp; Fund Escrow
                            </button>
                          ) : isAssigned ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                              Assigned
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Make an Offer Gate / Form */}
              {task.escrowStatus === 'pending' && (
                !taskerProfile ? (
                  <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-950">
                        Want to earn money on this task?
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Sign in to the Tasker Portal to verify your profile and submit an offer.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onRequireTaskerLogin}
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Tasker Sign In to Bid
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void handleOfferSubmit(e)}
                    className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-950">
                          Submit Offer as {taskerProfile.displayName}
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Your public Tasker profile and quote will be shared with the Poster.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="offer-amount"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Offer Amount (USD)
                      </label>
                      <input
                        id="offer-amount"
                        type="number"
                        min="10"
                        required
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        className="w-full sm:w-48 px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="offer-pitch"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Message to Poster
                      </label>
                      <textarea
                        id="offer-pitch"
                        rows={2}
                        required
                        value={offerMessage}
                        onChange={(e) => setOfferMessage(e.target.value)}
                        placeholder="Describe your tools, availability, and relevant experience..."
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? 'Submitting...' : 'Submit Offer'}
                      </button>
                    </div>
                  </form>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
