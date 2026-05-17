import { useParams } from "react-router-dom";
import { QueueDashboard } from "../../features/ticket/ui/QueueDashboard";

export const PublicDashboardPage = () => {
  const { slug } = useParams<{ slug: string }>();

  if (!slug) {
    return (
      <div
        style={{
          display: "flex",
          height: "100vh",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--danger-color)",
          fontSize: "1.2rem",
          fontWeight: "bold",
          background: "var(--background-color)",
        }}
      >
        Lien invalide : Veuillez spécifier une agence dans l'URL.
      </div>
    );
  }

  return <QueueDashboard slug={slug} />;
};
