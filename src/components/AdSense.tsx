import React, { useEffect, useRef } from 'react';

interface AdSenseProps {
  client?: string;
  slot: string;
  format?: 'auto' | 'fluid' | 'rectangle';
  responsive?: 'true' | 'false';
  className?: string;
  style?: React.CSSProperties;
}

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

const AdSense: React.FC<AdSenseProps> = ({ 
  client, 
  slot, 
  format = 'auto', 
  responsive = 'true',
  className = '',
  style = { display: 'block' }
}) => {
  const adRef = useRef<HTMLModElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    // Small delay to ensure DOM is ready and avoid race conditions
    const timer = setTimeout(() => {
      try {
        if (typeof window !== 'undefined' && adRef.current) {
          // Initialize global array if missing
          window.adsbygoogle = window.adsbygoogle || [];
          
          // Check if this specific element is already processed by AdSense
          const isInitialized = adRef.current.getAttribute('data-adsbygoogle-status') === 'done';
          
          if (!isInitialized && !initialized.current) {
            window.adsbygoogle.push({});
            initialized.current = true;
          }
        }
      } catch (e: any) {
        // Silently catch the specific error as it's often a race condition in React
        if (!e?.message?.includes('already have ads in them')) {
          console.error('AdSense error:', e);
        }
      }
    }, 200);
    
    return () => {
      clearTimeout(timer);
    };
  }, [slot]); // Re-run if slot changes (though ideally slot should be stable)

  const publisherId = client || import.meta.env.VITE_ADSENSE_PUB_ID || 'ca-pub-5202279528592832';

  return (
    <div className={`adsense-container ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={style}
        data-ad-client={publisherId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive}
      />
    </div>
  );
};

export default AdSense;
