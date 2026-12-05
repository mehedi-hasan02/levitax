"use client";

import {
  createContext,
  use,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import type { DeskId } from "./office-plan";

export type Visit = { desk: DeskId; ask: string; reply: string };

type Listener = (visits: Visit[]) => void;

export type ChatMessage = {
  id: number;
  role: "user" | "assistant" | "error";
  text: string;
  helpers?: DeskId[];
  sources?: { source: string; section: string | null }[];
};

type ChatStore = {
  messages: ChatMessage[];
  setMessages: Dispatch<SetStateAction<ChatMessage[]>>;
  sessionId: string | null;
  setSessionId: Dispatch<SetStateAction<string | null>>;
};

type OfficeEvents = {
  sendVisits: (visits: Visit[]) => void;
  listen: (listener: Listener) => () => void;
  chat: ChatStore;
};

const OfficeEventsContext = createContext<OfficeEvents | null>(null);

function createChannel() {
  const listeners = new Set<Listener>();
  return {
    sendVisits: (visits: Visit[]) => {
      for (const listener of listeners) listener(visits);
    },
    listen: (listener: Listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function OfficeEventsProvider({ children }: { children: ReactNode }) {
  const [channel] = useState(createChannel);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);

  return (
    <OfficeEventsContext
      value={{
        ...channel,
        chat: { messages, setMessages, sessionId, setSessionId },
      }}
    >
      {children}
    </OfficeEventsContext>
  );
}

export function useOfficeEvents() {
  const events = use(OfficeEventsContext);
  if (!events) {
    throw new Error("useOfficeEvents must be used inside OfficeEventsProvider");
  }
  return events;
}
