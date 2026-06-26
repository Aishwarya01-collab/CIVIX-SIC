import React from 'react';
import { FaUserPlus, FaFileAlt, FaCheckDouble, FaComments, FaChartLine, FaShieldAlt, FaUserTie, FaExchangeAlt, FaMicrophone, FaBolt, FaMapMarkedAlt, FaChartPie, FaRobot } from 'react-icons/fa';

const GuideCard = ({ title, steps, icon, color }) => (
  <div className="bg-darkCard rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-darkBorder overflow-hidden hover:shadow-[0_0_25px_rgba(0,243,255,0.2)] hover:border-neonCyan/50 transition-all duration-300 group">
    <div className={`bg-gradient-to-r ${color} p-5 text-white flex items-center shadow-md relative`}>
      <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors pointer-events-none"></div>
      <span className="text-3xl mr-4 relative z-10 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">{icon}</span>
      <h3 className="text-xl font-bold font-display tracking-widest uppercase relative z-10 drop-shadow-md">{title}</h3>
    </div>
    <div className="p-8">
      <div className="space-y-8 pl-2 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-darkBorder before:to-transparent">
        {steps.map((step, index) => (
          <div key={index} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group/step cursor-default">
            
            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-darkCard bg-darkBg text-neonCyan font-bold shadow-[0_0_10px_rgba(0,243,255,0.3)] shrink-0 md:order-1 md:group-odd/step:-translate-x-1/2 md:group-even/step:translate-x-1/2 z-10 mx-auto transition-transform group-hover/step:scale-110 group-hover/step:border-neonCyan/30 group-hover/step:shadow-[0_0_15px_rgba(0,243,255,0.8)] relative">
              {index + 1}
            </div>

            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-darkBg border border-darkBorder p-5 rounded-xl shadow-inner group-hover/step:border-neonPurple/50 transition-colors">
              <h4 className="text-base font-bold text-white mb-2 font-display tracking-wide group-hover/step:text-neonPurple transition-colors">{step.title}</h4>
              <p className="text-sm text-gray-400 leading-relaxed group-hover/step:text-gray-300 transition-colors">{step.description}</p>
            </div>
            
          </div>
        ))}
      </div>
    </div>
  </div>
);

const PlatformGuide = () => {
  const citizenSteps = [
    {
      title: 'Register / Login',
      description: 'Create an account or log in easily using your mobile number and fast OTP verification.',
    },
    {
      title: 'Submit a Complaint',
      description: 'Fill out a simple form detailing the problem, department, and location. You can upload images or use the voice complaint feature. The system auto-generates a title.',
    },
    {
      title: 'Community Verification',
      description: 'Nearby citizens verify your complaint to confirm its authenticity, generating a confidence score to filter out suspicious reports.',
    },
    {
      title: 'Chat with Officer',
      description: 'Directly communicate with the assigned officer regarding your issue via the built-in chat, with real-time notifications.',
    },
    {
      title: 'Track Complaint Status',
      description: 'Monitor your complaint\'s journey through statuses like Pending, Under Review, Resolved, or Suspicious in your personal dashboard.',
    }
  ];

  const officerSteps = [
    {
      title: 'Officer Login',
      description: 'Log in with official credentials. You only receive complaints relevant to your specific department and district.',
    },
    {
      title: 'View Assigned Complaints',
      description: 'Review auto-assigned complaints directed accurately through location-based routing.',
    },
    {
      title: 'Respond to Citizens',
      description: 'Chat directly with citizens to request additional information and keep them updated on progress.',
    },
    {
      title: 'Transfer Complaint',
      description: 'If a complaint is misdirected, provide a valid reason to transfer it to another department for approval.',
    },
    {
      title: 'Resolve Complaints',
      description: 'Update the status to resolved once the issue is fixed. The transparency heat map updates in real-time.',
    }
  ];

  return (
    <section className="mt-8 mb-12 animate-fade-in text-gray-300 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-16 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-32 bg-neonPurple/10 blur-[100px] rounded-full pointer-events-none"></div>
        <h2 className="text-4xl md:text-5xl font-black text-white inline-block relative font-display tracking-widest uppercase drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
          Platform Guide <span className="text-transparent bg-clip-text bg-gradient-to-r from-neonCyan to-neonPurple drop-shadow-[0_0_8px_rgba(0,243,255,0.6)]">– Instructions</span>
        </h2>
        <p className="text-gray-400 mt-6 max-w-2xl mx-auto text-lg font-medium tracking-wide">
          A simple, transparent, and efficient way to register and resolve civic grievances.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
        <GuideCard 
          title="For Citizens" 
          icon={<FaUserPlus />} 
          color="from-neonPurple to-indigo-900 border-b border-neonPurple"
          steps={citizenSteps} 
        />
        <GuideCard 
          title="For Government Officers" 
          icon={<FaUserTie />} 
          color="from-green-900 to-[#1A1A10] border-b border-electricGreen"
          steps={officerSteps} 
        />
      </div>

      <div className="bg-darkCard rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-neonCyan/30 overflow-hidden mb-16 p-8 md:p-10 hover:shadow-[0_0_30px_rgba(0,243,255,0.15)] transition-all relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-neonCyan/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
        
        <div className="flex items-center mb-10 border-b border-darkBorder pb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#0B0F19] border border-neonCyan/50 text-neonCyan flex items-center justify-center text-3xl mr-6 shadow-[0_0_15px_rgba(0,243,255,0.3)] transform -rotate-6 group-hover:rotate-0 transition-transform">
            <FaChartPie className="drop-shadow-[0_0_8px_rgba(0,243,255,0.8)]" />
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white font-display tracking-wider drop-shadow-md">Transparency Dashboard Guide</h3>
            <p className="text-gray-400 text-sm mt-2 tracking-wide font-medium uppercase">Access completely public problem resolution metrics.</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
          <div className="bg-[#0B0F19] p-6 rounded-xl border border-darkBorder shadow-inner hover:border-neonCyan/50 hover:shadow-[0_0_15px_rgba(0,243,255,0.2)] transition-all transform hover:-translate-y-1">
            <FaMapMarkedAlt className="text-3xl text-neonCyan mb-4 drop-shadow-[0_0_5px_rgba(0,243,255,0.6)]" />
            <h4 className="font-bold text-white mb-3 text-lg font-display tracking-wide">Public Heatmaps</h4>
            <p className="text-sm text-gray-400 leading-relaxed">Analyze civic issues dynamically. <span className="text-neon-red font-bold">Red</span> indicates unresolved problems, while <span className="text-electricGreen font-bold">Green</span> shows resolved ones.</p>
          </div>
          <div className="bg-[#0B0F19] p-6 rounded-xl border border-darkBorder shadow-inner hover:border-neonPurple/50 hover:shadow-[0_0_15px_rgba(176,38,255,0.2)] transition-all transform hover:-translate-y-1">
            <FaFileAlt className="text-3xl text-neonPurple mb-4 drop-shadow-[0_0_5px_rgba(176,38,255,0.6)]" />
            <h4 className="font-bold text-white mb-3 text-lg font-display tracking-wide">Detailed View</h4>
            <p className="text-sm text-gray-400 leading-relaxed">Click any complaint marker on the map to see full public details, descriptions, and current status.</p>
          </div>
          <div className="bg-[#0B0F19] p-6 rounded-xl border border-darkBorder shadow-inner hover:border-electricGreen/50 hover:shadow-[0_0_15px_rgba(57,255,20,0.2)] transition-all transform hover:-translate-y-1">
            <FaChartLine className="text-3xl text-electricGreen mb-4 drop-shadow-[0_0_5px_rgba(57,255,20,0.6)]" />
            <h4 className="font-bold text-white mb-3 text-lg font-display tracking-wide">Real-time Statistics</h4>
            <p className="text-sm text-gray-400 leading-relaxed">View live metrics using interactive pie charts showcasing the ratio of resolved to unresolved issues.</p>
          </div>
        </div>
      </div>

      <div className="bg-[#0B0F19] rounded-2xl p-8 md:p-10 text-white shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-neonPurple/50 relative overflow-hidden group">
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-neonPurple/20 rounded-full blur-[80px] pointer-events-none group-hover:bg-neonPurple/30 transition-colors duration-700"></div>
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-neonCyan/10 rounded-full blur-[80px] pointer-events-none group-hover:bg-neonCyan/20 transition-colors duration-700"></div>
        
        <div className="relative z-10 border-b border-darkBorder pb-6 mb-8">
          <h3 className="text-3xl font-bold flex items-center font-display tracking-widest uppercase drop-shadow-[0_0_5px_rgba(255,255,255,0.3)]"><FaBolt className="mr-4 text-neon-amber drop-shadow-[0_0_10px_rgba(245,158,11,0.8)] animate-pulse" /> Additional Features</h3>
        </div>
        
        <div className="relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-darkBg backdrop-blur-md rounded-xl p-6 border border-darkBorder shadow-inner hover:border-gray-500 transition-colors group/item">
              <div className="text-neonPurple text-3xl mb-4 group-hover/item:scale-110 transition-transform drop-shadow-[0_0_5px_rgba(176,38,255,0.6)]"><FaRobot /></div>
              <h4 className="font-bold text-white mb-2 text-base font-display tracking-wide">Smart Title Gen</h4>
              <p className="text-gray-400 text-sm leading-relaxed">AI automatically generates an accurate, concise title directly from your complaint description.</p>
            </div>
            <div className="bg-darkBg backdrop-blur-md rounded-xl p-6 border border-darkBorder shadow-inner hover:border-gray-500 transition-colors group/item">
              <div className="text-electricGreen text-3xl mb-4 group-hover/item:scale-110 transition-transform drop-shadow-[0_0_5px_rgba(57,255,20,0.6)]"><FaMicrophone /></div>
              <h4 className="font-bold text-white mb-2 text-base font-display tracking-wide">Voice Complaints</h4>
              <p className="text-gray-400 text-sm leading-relaxed">Record your grievance using voice; the platform will automatically convert it into text for submission.</p>
            </div>
            <div className="bg-darkBg backdrop-blur-md rounded-xl p-6 border border-darkBorder shadow-inner hover:border-gray-500 transition-colors group/item">
              <div className="text-neon-red text-3xl mb-4 group-hover/item:scale-110 transition-transform drop-shadow-[0_0_5px_rgba(239,68,68,0.6)]"><FaShieldAlt /></div>
              <h4 className="font-bold text-white mb-2 text-base font-display tracking-wide">Spam Prevention</h4>
              <p className="text-gray-400 text-sm leading-relaxed">To maintain quality and reduce spam, each user is securely limited to a maximum of 3 complaints per day.</p>
            </div>
            <div className="bg-darkBg backdrop-blur-md rounded-xl p-6 border border-darkBorder shadow-inner hover:border-gray-500 transition-colors group/item">
              <div className="text-neonCyan text-3xl mb-4 group-hover/item:scale-110 transition-transform drop-shadow-[0_0_5px_rgba(0,243,255,0.6)]"><FaExchangeAlt /></div>
              <h4 className="font-bold text-white mb-2 text-base font-display tracking-wide">Smart Routing</h4>
              <p className="text-gray-400 text-sm leading-relaxed">Issues are instantly routed to the exact officer responsible for your specific district and department.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformGuide;
