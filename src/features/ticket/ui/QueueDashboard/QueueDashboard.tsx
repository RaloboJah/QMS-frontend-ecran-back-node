import React, { useState, useEffect, useRef, useMemo, memo } from "react";
import "./QueueDashboard.css";
import { apiClient } from "../../../../shared/api/apiClient";
import { sortByPriority } from "../../../../shared/utils/priorityUtils";

interface DashboardTicket {
  id: string;
  numero_ticket: string;
  status: string;
  nom_guichet: string | null;
  agence_id: string;
  service_id: string;
  user_id: string | null;
  priority_id?: string | null;
  niveau: string;
  date_debut: string | null;
  date_fin: string | null;
  created_at: string;
  priority?: {
    valeur: number;
    couleur: string;
    nom: string;
  } | null;
}

interface QueueDashboardProps {
  slug?: string;
}

let speechUnlocked = false;

function unlockSpeech(): void {
  if (speechUnlocked || !window.speechSynthesis) return;

  const silentUtterance = new SpeechSynthesisUtterance("");
  silentUtterance.volume = 0;
  window.speechSynthesis.speak(silentUtterance);
  speechUnlocked = true;
}

if (typeof document !== "undefined") {
  document.addEventListener("click", unlockSpeech, { once: true });
  document.addEventListener("touchstart", unlockSpeech, { once: true });
}

let lastAnnouncementTime = 0;
let lastAnnouncementKey = "";

function announceTicket(
  numeroTicket: string,
  nomGuichet: string | null,
  appellationMap: Record<string, string> = {},
): void {
  if (!window.speechSynthesis) return;

  const appellation = nomGuichet ? appellationMap[nomGuichet] : null;
  const guichetMatch = nomGuichet?.match(/(\d+)/);
  const guichetNum = guichetMatch ? parseInt(guichetMatch[1], 10) : null;
  const guichetText = appellation
    ? appellation
    : guichetNum !== null
      ? `Guichet ${guichetNum}`
      : "guichet";

  const ticketMatches = numeroTicket.match(/([A-Z]*)0*(\d+)/i);
  const prononceTicket = ticketMatches
    ? `${ticketMatches[1]} ${ticketMatches[2]}`.trim()
    : numeroTicket;

  const announcementText = `${prononceTicket}, ${guichetText}`;

  const now = Date.now();
  const currentKey = prononceTicket.replace(/\s/g, '').toLowerCase();

  if (currentKey === lastAnnouncementKey && now - lastAnnouncementTime < 4000) {
    return;
  }
  lastAnnouncementTime = now;
  lastAnnouncementKey = currentKey;

  const speak = () => {
    const voices = window.speechSynthesis.getVoices();

    let selectedVoice = voices.find(
      (v) =>
        v.name.includes("Google") &&
        (v.lang === "fr-FR" || v.lang.startsWith("fr")),
    );

    if (!selectedVoice) {
      selectedVoice = voices.find((v) => v.lang === "fr-FR" || v.lang.startsWith("fr"));
    }

    if (!selectedVoice && voices.length > 0) {
      selectedVoice = voices[0];
    }

    if (!selectedVoice && voices.length === 0) {
      console.warn("Voix non prêtes, nouvel essai dans 500ms...");
      setTimeout(speak, 500);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(announcementText);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.lang = "fr-FR";
    utterance.rate = 0.40;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    setTimeout(() => {
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    }, 100);
  };

  if (window.speechSynthesis.getVoices().length === 0) {
    window.speechSynthesis.onvoiceschanged = () => {
      speak();
      window.speechSynthesis.onvoiceschanged = null;
    };
  } else {
    speak();
  }
}

const YouTubePlayer: React.FC = memo(() => {
  const youtubeUrl = import.meta.env.VITE_YOUTUBE_URL as string | undefined;

  if (!youtubeUrl) {
    return (
      <div className="video-panel video-panel--empty">
        <div className="video-panel-idle">
          <span className="video-panel-idle-icon">📺</span>
        </div>
      </div>
    );
  }

  return (
    <div className="video-panel">
      <iframe
        className="video-player"
        src={youtubeUrl}
        title="Vidéo publicitaire"
        allow="autoplay; encrypted-media"
        allowFullScreen
        style={{ border: "none" }}
      />
    </div>
  );
});

import { useTheme } from "../../../../shared/context/ThemeContext";

export const QueueDashboard: React.FC<QueueDashboardProps> = ({ slug }) => {
  const [tickets, setTickets] = useState<DashboardTicket[]>([]);
  const [popupTicket, setPopupTicket] = useState<DashboardTicket | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [guichetAppellations, setGuichetAppellations] = useState<Record<string, string>>({});
  
  const appellationsRef = useRef<Record<string, string>>({});
  const announcedTicketsRef = useRef<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const { applyColorsLocally } = useTheme();

  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    if (!slug) return;

    const showAndAnnounceTicket = (ticket: DashboardTicket) => {
      setPopupTicket(ticket);
      setTimeout(() => setPopupTicket(null), 5000);

      setTimeout(() => {
        announceTicket(
          ticket.numero_ticket,
          ticket.nom_guichet,
          appellationsRef.current
        );
      }, 300);
    };

    const fetchDashboardData = async () => {
      try {
        const response = await apiClient.get(`/public/ecran/data/${slug}`);
        if (response.guichetAppellations) {
          setGuichetAppellations(response.guichetAppellations);
          appellationsRef.current = response.guichetAppellations;
        }
        
        if (response.theme) {
          applyColorsLocally({
            primaryColor: response.theme.primary_color || "#8b5cf6",
            secondaryColor: response.theme.secondary_color || "#d4145a"
          });
        }

        if (response.tickets) {
          const freshTickets: DashboardTicket[] = response.tickets;
          setTickets(freshTickets);

          // Detect new called tickets and rappels
          freshTickets.forEach((t: any) => {
            if (t.status === "called") {
              const signature = `${t.id}_${t.updated_at || t.updatedAt || ''}`;
              if (!announcedTicketsRef.current.has(signature)) {
                announcedTicketsRef.current.add(signature);
                showAndAnnounceTicket(t);
              }
            }
          });
        }
      } catch (err) {
        console.error("Erreur polling écran:", err);
      }
    };

    // Appel initial
    fetchDashboardData();

    // Polling toutes les 5 secondes
    const intervalId = setInterval(fetchDashboardData, 5000);

    return () => clearInterval(intervalId);
  }, [slug]);

  const waitingTickets = useMemo(
    () => sortByPriority(tickets.filter((t) => t.status === "waiting") as any),
    [tickets],
  );
  const MAX_SIDEBAR = 10;

  // Liste combinée : triée par created_at pour rester stable entre chaque poll
  const sidebarTickets = useMemo(() => {
    const called = tickets
      .filter((t) => t.status === "called")
      .sort((a: any, b: any) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

    const remainingSlots = MAX_SIDEBAR - called.length;

    const done = remainingSlots > 0
      ? tickets
          .filter((t) => t.status === "done")
          .sort((a: any, b: any) =>
            new Date(b.date_fin || b.created_at).getTime() -
            new Date(a.date_fin || a.created_at).getTime()
          )
          .slice(0, remainingSlots)
      : [];

    return [...called, ...done];
  }, [tickets]);

  const getGuichetNumber = (nomGuichet: string | null): string => {
    if (!nomGuichet) return "—";
    const match = nomGuichet.match(/(\d+)/);
    if (!match) return nomGuichet;
    return match[1].padStart(2, "0");
  };

  // Le défilement automatique a été désactivé à votre demande

  if (!slug) {
    return (
      <div
        className="dashboard-container"
        style={{ justifyContent: "center", alignItems: "center" }}
      >
        <div style={{ textAlign: "center", padding: "3rem" }}>
          <h2 style={{ fontSize: "2rem", marginBottom: "1rem" }}>
            Agence non configurée
          </h2>
          <p style={{ fontSize: "1.2rem", opacity: 0.8 }}>
            Veuillez utiliser un lien spécifiant une agence (ex:
            /nom-agence/screen).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-bg-decorator shape-1"></div>
      <div className="dashboard-bg-decorator shape-2"></div>
      <div className="dashboard-bg-decorator shape-3"></div>

      <button
        className="fullscreen-btn"
        onClick={toggleFullscreen}
        title={
          isFullscreen ? "Quitter le plein écran" : "Passer en plein écran"
        }
      >
        {isFullscreen ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          </svg>
        )}
      </button>

      <main className="dashboard-main">
        <div className="dashboard-left-zone">
          <YouTubePlayer />

          {popupTicket && (
            <div className="announcement-overlay">
              <div className="announcement-card">
                <span className="announcement-label">NUMÉRO APPELÉ</span>
                <h2 className="announcement-number">
                  {popupTicket.numero_ticket}
                </h2>
                <p className="announcement-subtext">est attendu au</p>
                <div
                  className="counter-box"
                  style={{ width: "auto", padding: "0 2rem" }}
                >
                  <span className="counter-number" style={{ fontSize: "3rem" }}>
                    {guichetAppellations[popupTicket.nom_guichet || ""] ||
                      popupTicket.nom_guichet ||
                      "—"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="queue-sidebar">
          <div className="queue-list-header">
            <span className="queue-title-text">FILE D'ATTENTE</span>
          </div>
          <div className="queue-header-labels">
            <span>TICKET</span>
            <span>GUICHET</span>
          </div>
          <div className="queue-scroll-area" ref={scrollRef}>
            {sidebarTickets.map((item) => (
              <div
                key={item.id}
                className={`queue-row ${item.status === "called" ? "active-row" : ""}`}
                style={item.status === "done" ? { opacity: 0.45 } : {}}
              >
                <span className="queue-ticket">{item.numero_ticket}</span>
                <div
                  className="queue-counter-circle"
                  style={item.status === "done" ? { backgroundColor: "rgba(255,255,255,0.15)" } : {}}
                >
                  {getGuichetNumber(item.nom_guichet)}
                </div>
              </div>
            ))}
            {sidebarTickets.length === 0 && (
              <div style={{ textAlign: "center", padding: "2rem", opacity: 0.6 }}>
                Aucun ticket pour le moment
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
};
