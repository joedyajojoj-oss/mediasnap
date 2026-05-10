interface LegalProps {
  type: 'privacy' | 'terms' | 'contact';
}

export default function LegalPage({ type }: LegalProps) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      body: 'Your privacy is important to us. It is SnapMedia\'s policy to respect your privacy regarding any information we may collect from you across our website. We only ask for personal information when we truly need it to provide a service to you. We collect it by fair and lawful means, with your knowledge and consent. We also let you know why we’re collecting it and how it will be used.'
    },
    terms: {
      title: 'Terms of Service',
      body: 'By accessing the website at SnapMedia, you are agreeing to be bound by these terms of service, all applicable laws and regulations, and agree that you are responsible for compliance with any applicable local laws. If you do not agree with any of these terms, you are prohibited from using or accessing this site.'
    },
    contact: {
      title: 'Contact Us',
      body: 'Have questions or feedback? We\'d love to hear from you. Please reach out to us at support@snapmedia.example.com and we will get back to you as soon as possible. Our team is available 24/7 to assist with any download issues.'
    }
  };

  const { title, body } = content[type];

  return (
    <div className="max-w-3xl mx-auto px-4 py-20">
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 md:p-16 shadow-2xl dark:shadow-black/40 border border-gray-100 dark:border-gray-800 transition-colors">
        <h1 className="text-3xl md:text-5xl font-black text-gray-900 dark:text-white mb-10 tracking-tighter">{title}</h1>
        <div className="prose prose-blue max-w-none text-gray-500 dark:text-gray-400 leading-loose font-medium text-sm">
          <p className="mb-8">{body}</p>
          <div className="mb-8 p-6 bg-blue-50/50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-900/30 italic text-blue-700 dark:text-blue-400">
            Our service is designed to be as transparent as possible. We do not store files on our servers; we simply provide a bridge to the original content hosted on social media platforms.
          </div>
          <h2 className="text-xs font-black text-gray-900 dark:text-white mt-12 mb-6 uppercase tracking-[0.2em] flex items-center gap-3">
            <span className="w-8 h-[2px] bg-blue-600"></span>
            Section 1.1 - Data Protection
          </h2>
          <p>
            We implement a variety of security measures to maintain the safety of your temporary data when you enter, submit, or access your information.
          </p>
        </div>
      </div>
    </div>
  );
}
