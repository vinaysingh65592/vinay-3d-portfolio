export const STORAGE_KEY = 'vinay_3d_openworld_portfolio_v7';
export const INBOX_STORAGE_KEY = 'vinay_3d_portfolio_inbox_v1';

export const WORLD_BOUNDS = 92;

export const LANDMARKS_DEF = [
    { id: 'hero',     hotkey: '1', name: 'HERO CORE',       x: 0,   z: -32, color: 0x00f0ff, hex: '#00f0ff', shape: 'octa' },
    { id: 'about',    hotkey: '2', name: 'ABOUT HQ',        x: 38,  z: -18, color: 0x8b5cf6, hex: '#8b5cf6', shape: 'icosa' },
    { id: 'skills',   hotkey: '3', name: 'SKILLS FOUNDRY',  x: 38,  z: 24,  color: 0x10b981, hex: '#10b981', shape: 'knot' },
    { id: 'projects', hotkey: '4', name: 'PROJECTS EXPO',   x: 0,   z: 42,  color: 0x38bdf8, hex: '#38bdf8', shape: 'cube' },
    { id: 'timeline', hotkey: '5', name: 'TIMELINE TOWER',  x: -38, z: 24,  color: 0xf59e0b, hex: '#f59e0b', shape: 'cone' },
    { id: 'contact',  hotkey: '6', name: 'CONTACT STATION', x: -38, z: -18, color: 0xf43f5e, hex: '#f43f5e', shape: 'dodeca' }
];

export const DEFAULT_DATA = {
    theme: {
        bg: '#070b14',
        primary: '#00f0ff',
        secondary: '#8b5cf6',
        emerald: '#10b981'
    },
    profile: {
        name: 'Vinay Singh',
        role: 'Full-Stack & Core Java Developer',
        tagline: 'B.Tech CS & IT (DDU Gorakhpur University) • Based in Bengaluru • Google Cloud Arcade Legend Tier',
        location: 'Bengaluru, India',
        bio: 'Passionate Full-Stack & Core Java Developer building scalable web applications, AI-powered platforms, and interactive 3D web experiences. Currently sharpening full-stack engineering at TAP Academy Bengaluru with strong foundations in Java, React, Node.js, SQL/MongoDB, and Cloud.',
        stats: [
            { label: 'B.Tech CGPA', value: '8.04' },
            { label: 'Diploma Score', value: '75%' },
            { label: 'Cloud Tier', value: 'Legend' },
            { label: 'Base City', value: 'Bengaluru' }
        ]
    },
    skills: [
        'Core Java', 'Python', 'JavaScript', 'React', 'Next.js',
        'Node.js', 'Express.js', 'PHP', 'HTML5/CSS3', 'SQL',
        'MongoDB', 'DSA', 'Git/GitHub', 'Google Cloud'
    ],
    projects: [
        {
            id: 'tile-warehouse',
            title: 'Tile Warehouse Management System',
            category: 'Full-Stack ERP',
            tech: ['Java', 'React', 'Node.js', 'SQL'],
            summary: 'End-to-end inventory, batch tracking, supplier billing, and real-time stock analytics built for high-volume tile warehouse operations.',
            highlights: ['Real-time SKU & pallet tracking', 'Automated GST invoice generation', 'Low-stock alerts & dispatch logs'],
            artifact: 'cubes'
        },
        {
            id: 'creatorflow',
            title: 'creatorflow-commerce-1',
            category: 'Instagram Reels E-Commerce',
            tech: ['Next.js', 'React', 'MongoDB', 'Tailwind'],
            summary: 'Shoppable Instagram Reels e-commerce platform enabling creators to tag products directly inside short-form video feeds with instant checkout.',
            highlights: ['Vertical swipeable Reels storefront', 'Creator analytics & commission dashboard', 'Fast cart & order management'],
            artifact: 'ring'
        },
        {
            id: 'health-ai',
            title: 'Intelligent Health & Medicine Recommendation System',
            category: 'AI / Healthcare (Gemini API)',
            tech: ['Python', 'Gemini API', 'React', 'Express.js'],
            summary: 'AI-driven symptom analysis and medicine guidance assistant powered by Google Gemini API with structured precautions and dosage awareness.',
            highlights: ['Gemini API contextual triage', 'Medicine interaction & precaution cards', 'Responsive patient history view'],
            artifact: 'helix'
        },
        {
            id: 'student-security',
            title: 'Student Security System',
            category: 'Safety & Real-Time Tracking',
            tech: ['JavaScript', 'Node.js', 'MongoDB', 'GPS API'],
            summary: 'Campus & commute safety platform with SOS triggers, live location telemetry, and instant guardian/admin notifications.',
            highlights: ['One-tap SOS alert broadcast', 'Live geofence & route monitoring', 'Role-based admin command panel'],
            artifact: 'orbital'
        }
    ],
    timeline: [
        { period: '2026', title: 'TAP Academy Bengaluru', org: 'Full-Stack & Core Java Training', desc: 'Intensive full-stack engineering program in Bengaluru covering Core Java, Advanced Java, DSA, SQL, and modern frontend frameworks.' },
        { period: 'May 2026', title: 'B.Tech Graduation (CS & IT)', org: 'DDU Gorakhpur University', desc: 'Graduating in Computer Science & Information Technology with 8.04 CGPA.' },
        { period: '2025', title: 'Tile Warehouse Supervisor', org: 'Operations & Inventory Systems', desc: 'Managed warehouse inventory workflows and engineered the Tile Warehouse Management System to digitize stock & dispatch.' },
        { period: '2024 – 2025', title: 'Google Cloud Arcade Legend Tier', org: 'Google Cloud', desc: 'Achieved Legend Tier by completing hands-on cloud architecture, Kubernetes, AI/ML, and DevOps labs.' },
        { period: '2024', title: 'Industrial Training', org: 'North Eastern Railway', desc: 'Completed industrial training exploring enterprise railway IT infrastructure, networking, and operational software.' },
        { period: '2023', title: 'Software Development Internship', org: 'SOFTPRO INDIA', desc: 'Built full-stack web modules using PHP, JavaScript, HTML5/CSS3, and relational databases.' }
    ],
    contact: {
        email: 'vinaysingh.dev@example.com',
        github: 'https://github.com/vinaysingh',
        linkedin: 'https://linkedin.com/in/vinaysingh',
        location: 'Bengaluru, Karnataka, India'
    }
};
