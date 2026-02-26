"use client";

interface Conversation {
  id: string;
  title: string;
  createdAt: string;
}

interface SidebarProps {
  conversations: Conversation[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}

export default function Sidebar({
  conversations,
  currentId,
  onSelect,
  onNew,
}: SidebarProps) {
  return (
    <div className="w-64 bg-emerald-900 text-white h-screen flex flex-col">
      <div className="p-3">
        <button
          onClick={onNew}
          className="w-full flex items-center gap-2 rounded-md border border-emerald-700 px-3 py-2 text-sm hover:bg-emerald-800 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New chat
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        {conversations.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`w-full text-left rounded-md px-3 py-2 text-sm truncate mb-0.5 transition-colors ${
              currentId === conv.id
                ? "bg-emerald-700 text-white"
                : "text-emerald-200 hover:bg-emerald-800"
            }`}
          >
            {conv.title}
          </button>
        ))}
      </nav>
    </div>
  );
}
