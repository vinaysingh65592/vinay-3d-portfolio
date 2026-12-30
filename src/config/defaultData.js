export const STORAGE_KEY = 'vinay_island_portfolio_v1';
export const INBOX_STORAGE_KEY = 'vinay_3d_portfolio_inbox_v1';

export const ISLAND_RADIUS = 56;

export const LIGHTING_PRESETS = {
    day: {
        label: 'DAY',
        sky: '#cfeaff',
        fog: '#dff1ff',
        fogDensity: 0.0052,
        hemiSky: 0xffffff,
        hemiGround: 0x7cb35b,
        hemiIntensity: 0.85,
        sunColor: 0xfff5dc,
        sunIntensity: 1.15,
        sunPos: [38, 56, 32],
        water: '#22b3c7',
        grass: '#7ec85b',
        sand: '#f0d79e',
        ambientLights: false
    },
    sunset: {
        label: 'SUNSET',
        sky: '#ffbe8d',
        fog: '#ffd2a8',
        fogDensity: 0.0058,
        hemiSky: 0xffd2a6,
        hemiGround: 0x6c4c63,
        hemiIntensity: 0.78,
        sunColor: 0xff8a4c,
        sunIntensity: 1.25,
        sunPos: [-48, 22, 26],
        water: '#1e8da3',
        grass: '#7ca84c',
        sand: '#e8b97c',
        ambientLights: false
    },
    night: {
        label: 'NIGHT',
        sky: '#0c1528',
        fog: '#12203b',
        fogDensity: 0.0068,
        hemiSky: 0x5c7cfa,
        hemiGround: 0x162133,
        hemiIntensity: 0.55,
        sunColor: 0x9ec5ff,
        sunIntensity: 0.42,
        sunPos: [-32, 46, -24],
        water: '#0c4f70',
        grass: '#2d5c48',
        sand: '#7a6c56',
        ambientLights: true
    }
};

export const ZONES_DEF = [
    { id: 'about',    hotkey: '1', name: 'ABOUT GARAGE',    x: -24, z: -18, padX: -16, padZ: -11, color: '#ff6b4a', hex: 0xff6b4a },
    { id: 'projects', hotkey: '2', name: 'PROJECTS DECK',   x: 20,  z: -20, padX: 18,  padZ: -9,  color: '#0ea5e9', hex: 0x0ea5e9 },
    { id: 'skills',   hotkey: '3', name: 'SKILLS & BOWLING',x: -24, z: 20,  padX: -14, padZ: 18,  color: '#10b981', hex: 0x10b981 },
    { id: 'timeline', hotkey: '4', name: 'TIMELINE TOWER',  x: 24,  z: 20,  padX: 16,  padZ: 17,  color: '#f59e0b', hex: 0xf59e0b },
    { id: 'contact',  hotkey: '5', name: 'CONTACT LIGHTHOUSE', x: 0, z: -38, padX: 0,  padZ: -29, color: '#ec4899', hex: 0xec4899 }
];

export const RAMPS_DEF = [
    // { center x, center z, width, length, yaw (direction going UP toward local -Z), maxH }
    { x: 0, z: 28, w: 6.5, l: 10, yaw: Math.PI / 2, maxH: 2.8 },
    { x: 34, z: 0, w: 6.0, l: 9.5, yaw: 0, maxH: 2.5 }
];

export const STARS_DEF = [
    { x: 0,   y: 1.5, z: -12 },
    { x: -34, y: 1.5, z: 0 },
    { x: -9,  y: 4.3, z: 28 },
    { x: 34,  y: 4.0, z: -9 },
    { x: -16, y: 1.5, z: -32 },
    { x: 31,  y: 1.5, z: 30 }
];

export const DEFAULT_DATA = {
    theme: {
        bg: '#cfeaff',
        primary: '#ff5e3a',
        secondary: '#0ea5e9',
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
            artifact: 'cubes',
            color: '#f97316'
        },
        {
            id: 'creatorflow',
            title: 'creatorflow-commerce-1',
            category: 'Instagram Reels E-Commerce',
            tech: ['Next.js', 'React', 'MongoDB', 'Tailwind'],
            summary: 'Shoppable Instagram Reels e-commerce platform enabling creators to tag products directly inside short-form video feeds with instant checkout.',
            highlights: ['Vertical swipeable Reels storefront', 'Creator analytics & commission dashboard', 'Fast cart & order management'],
            artifact: 'ring',
            color: '#0ea5e9'
        },
        {
            id: 'health-ai',
            title: 'Intelligent Health & Medicine Recommendation System',
            category: 'AI / Healthcare (Gemini API)',
            tech: ['Python', 'Gemini API', 'React', 'Express.js'],
            summary: 'AI-driven symptom analysis and medicine guidance assistant powered by Google Gemini API with structured precautions and dosage awareness.',
            highlights: ['Gemini API contextual triage', 'Medicine interaction & precaution cards', 'Responsive patient history view'],
            artifact: 'helix',
            color: '#10b981'
        },
        {
            id: 'student-security',
            title: 'Student Security System',
            category: 'Safety & Real-Time Tracking',
            tech: ['JavaScript', 'Node.js', 'MongoDB', 'GPS API'],
            summary: 'Campus & commute safety platform with SOS triggers, live location telemetry, and instant guardian/admin notifications.',
            highlights: ['One-tap SOS alert broadcast', 'Live geofence & route monitoring', 'Role-based admin command panel'],
            artifact: 'orbital',
            color: '#8b5cf6'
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
        github: 'https://github.com/vinaysingh65592',
        linkedin: 'https://linkedin.com/in/vinaysingh',
        location: 'Bengaluru, Karnataka, India'
    }
};
