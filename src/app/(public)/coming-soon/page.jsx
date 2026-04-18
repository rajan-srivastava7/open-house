"use client";

import { QrCode, Mail, Handshake, Share2, Users, Home } from 'lucide-react';
import { Inter } from 'next/font/google'; 
import Image from 'next/image';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
});

export default function ComingSoonPage() {
    return (
        <div className={`${inter.variable} font-sans bg-black text-white`}>
            <style jsx global>{`
        body {
          /* ✅ Use the CSS variable for the font */
          font-family: var(--font-inter), sans-serif;
        }
        #hero-section {
          background-image: url('https://images.unsplash.com/photo-1580587771525-78b9e3b9141f?q=80&w=2070&auto=format&fit=crop');
          background-size: cover;
          background-position: center;
        }
        .text-gradient {
          background: linear-gradient(to right, #fde047, #facc15);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
        }
        /* Simple pulse for the launch date */
        .yellow-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
            box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.4);
          }
          50% {
            opacity: .8;
            box-shadow: 0 0 0 8px rgba(250, 204, 21, 0);
          }
        }
      `}</style>

            <section id="hero-section" className="relative min-h-screen flex flex-col">
                <div className="absolute inset-0 bg-black/70"></div>

                <header className="relative z-10 w-full max-w-7xl mx-auto py-6 px-4 md:px-8">
                    <div className="flex items-center gap-3">
                        <Image src="/logo.png" width={30} height={30} />
                        <span className="text-xl font-bold">Open House Buddy</span>
                    </div>
                </header>

                <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center p-8">
                    <span className="text-yellow-400 font-bold tracking-widest text-sm uppercase">Coming Soon</span>
                    <h1 className="text-5xl md:text-7xl font-black mt-4 tracking-tight text-gradient">
                        Modernize Your Open House Experience
                    </h1>
                    <p className="text-lg md:text-xl text-gray-300 max-w-2xl mt-6">
                        Ditch the clipboard. Impress clients. OpenHouseBuddy is the all-in-one platform for modern agents to create stunning open houses, capture verified leads with QR codes, and automate follow-ups.
                    </p>
                    <div className="mt-12 bg-black/50 border border-yellow-400/50 rounded-full px-8 py-3 yellow-pulse">
                        <p className="text-lg font-medium text-yellow-300 tracking-wide">
                            LAUNCHING SOON
                        </p>
                    </div>
                </div>
            </section>

            <section className="bg-white text-black py-24 px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-4xl font-black text-center mb-4">A Smarter Way to Host</h2>
                    <p className="text-lg text-gray-600 text-center max-w-3xl mx-auto mb-20">
                        Your listings deserve more than a pen and paper. Give your guests a modern experience and give yourself the gift of automated lead capture.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <FeatureCard
                            icon={<QrCode className="w-9 h-9" />}
                            title="Instant Guest Sign-In"
                            description="Guests scan a beautiful, custom-branded QR code to sign in. No more unreadable handwriting or clipboards."
                        />

                        <FeatureCard
                            icon={<Mail className="w-9 h-9" />}
                            title="Automated Follow-ups"
                            description="Send 'Thank You' emails and texts automatically. Never let a warm lead go cold again."
                        />

                        <FeatureCard
                            icon={<Handshake className="w-9 h-9" />}
                            title="Lender Co-Branding"
                            description="Showcase your preferred lenders on every sign-in page to build trust and share leads instantly."
                        />
                    </div>
                </div>
            </section>

            <section className="bg-black py-24 px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

                    <div className="relative flex items-center justify-center">
                        <div className="w-64 h-[500px] bg-gray-900 border-8 border-gray-700 rounded-4xl p-4 shadow-2xl">
                            <div className="w-full h-full rounded-3xl bg-black flex flex-col items-center justify-center text-center p-4">
                                <QrCode className="w-32 h-32 text-yellow-400" />
                                <p className="text-lg font-medium text-white mt-4">Scan to Sign In</p>
                                <p className="text-sm text-gray-400">123 Main St</p>
                            </div>
                        </div>
                        <div className="absolute -right-10 bottom-0 w-48 bg-white rounded-lg shadow-xl p-3 transform translate-x-1/4 translate-y-1/4 lg:translate-x-0 lg:translate-y-0">
                            <p className="text-xs font-bold text-black mb-2">New Lead!</p>
                            <div className="flex items-center gap-2">
                                <img src="https://placehold.co/40x40/facc15/111827?text=D" alt="avatar" className="w-8 h-8 rounded-full" />
                                <div>
                                    <p className="text-sm font-medium text-black">David William</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="text-left">
                        <span className="text-yellow-400 font-bold tracking-widest text-sm uppercase">QR Codes & Lead Capture</span>
                        <h2 className="text-4xl font-bold mt-4">Scan. Sign In. Sorted.</h2>
                        <p className="text-lg text-gray-400 mt-6 mb-8">
                            Transform your open house into a high-tech experience. Guests are captured effortlessly, and their info appears in your dashboard instantly.
                        </p>
                        <ul className="space-y-4">
                            <li className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full bg-yellow-400 text-black flex items-center justify-center font-bold flex-shrink-0">1</div>
                                <p className="text-lg text-gray-300">Guests scan the QR code at the door.</p>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full bg-yellow-400 text-black flex items-center justify-center font-bold flex-shrink-0">2</div>
                                <p className="text-lg text-gray-300">They fill out a simple, custom form on their phone.</p>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full bg-yellow-400 text-black flex items-center justify-center font-bold flex-shrink-0">3</div>
                                <p className="text-lg text-gray-300">You get a verified lead in your dashboard—instantly.</p>
                            </li>
                        </ul>
                    </div>

                </div>
            </section>

            <footer className="bg-black text-gray-400 p-8 border-t border-gray-800">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex items-center gap-3">
                        <Image src="/logo.png" width={30} height={30} />
                        <span className="text-xl font-bold text-white">Open House Buddy</span>
                    </div>
                    <p className="text-center md:text-left text-sm">
                        &copy; 2025 OpenHouseBuddy. All rights reserved. <br />
                       
                    </p>
                    <div className="flex gap-4">
                        <a href="#" className="hover:text-yellow-400 transition-colors"><Users className="w-6 h-6" /></a>
                        <a href="#" className="hover:text-yellow-400 transition-colors"><Home className="w-6 h-6" /></a>
                        <a href="#" className="hover:text-yellow-400 transition-colors"><Mail className="w-6 h-6" /></a>
                    </div>
                </div>
            </footer>

        </div>
    );
}

function FeatureCard({ icon, title, description }) {
    return (
        <div className="flex flex-col items-center text-center p-8 bg-white rounded-2xl 
                   shadow-xl transition-all duration-300 
                   hover:shadow-2xl hover:-translate-y-2
                   ring-1 ring-gray-100">
            <div className="w-16 h-16 text-black bg-yellow-400 p-3 rounded-full flex items-center justify-center ring-4 ring-yellow-400/20">
                {icon}
            </div>
            <h3 className="text-2xl font-bold mt-6 text-black">{title}</h3>
            <p className="text-gray-600 mt-2">
                {description}
            </p>
        </div>
    );
}