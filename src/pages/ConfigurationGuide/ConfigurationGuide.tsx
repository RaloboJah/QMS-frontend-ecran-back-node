import React from 'react';
import { HiInformationCircle } from 'react-icons/hi';
import './ConfigurationGuide.css';

interface Props {
  type: "borne" | "screen";
}


export const ConfigurationGuide: React.FC<Props> = ({ type }) => {
  return (
    <div className="config-container">
      <div className="config-bg-decorator shape-1"></div>
      <div className="config-bg-decorator shape-2"></div>
      <div className="config-bg-decorator shape-3"></div>

      <div className="config-content">
        <h2 className="config-title">Configuration Requise</h2>
        <p className="config-text">
          Veuillez configurer l'URL avec l'identifiant de votre agence pour lier cet appareil.
        </p>
        <div className="config-code">
          <HiInformationCircle size={22} style={{ flexShrink: 0 }} />
          Exemple : /{type === 'borne' ? 'paris-centre/borne' : 'paris-centre/screen'}
        </div>
      </div>
    </div>
  );
};
