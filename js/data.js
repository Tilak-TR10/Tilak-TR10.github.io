const DEFAULT_PORTFOLIO_DATA = {
    "profile": {
        "brandBadge": "TR-10",
        "name": "Tilak Raval",
        "statusPill": "MEng ECE @ University of Waterloo · ERAB Lab & RoboHub",
        "roles": [
            "AI, Robotics & Embedded Systems Engineer",
            "MEng Researcher @ ERAB Lab & RoboHub",
            "ROS2, TinyML & Custom PCB Developer",
            "Computer Vision & Autonomous Systems Builder"
        ],
        "bio": "Master of Engineering student specializing in Artificial Intelligence and Robotics, with hands-on graduate research experience in autonomous navigation, embedded sensing, TinyML, and human-robot interaction. I bridge software (ROS2, Python, TensorFlow, CBF/CLF control) and hardware (custom ESP32-S3 PCBs, sensor fusion, power electronics) to deploy full-stack robotic systems from control theory to cloud telemetry dashboards.",
        "location": "Kitchener / Waterloo, Ontario, Canada",
        "educationTag": "UWaterloo ECE · GPA 86.14",
        "cardRole": "MEng ECE · AI & Robotics",
        "photoUrl": "profile.jpg",
        "labUrl": "https://www.erablab.com/people.html",
        "labLabel": "ERAB Lab @ UWaterloo",
        "scrollingHighlightsTitle": "Featured Projects",
        "enableScrollingHighlights": true,
        "footerText": "© 2026 Tilak Raval · Kitchener / Waterloo, ON · AI, Robotics & Embedded Systems"
    },
    "metrics": [
        {
            "value": "86.14",
            "label": "MEng ECE GPA @ UWaterloo"
        },
        {
            "value": "27 Builds",
            "label": "Mapped to YouTube & GitHub"
        },
        {
            "value": "98.8%",
            "label": "Quantized TinyML CNN Accuracy"
        },
        {
            "value": "4x Awards",
            "label": "Robotics & Hackathon Podiums"
        }
    ],
    "timeline": [],
    "experience": [
        {
            "id": "exp-erab",
            "title": "Researcher — ERAB Lab & RoboHub",
            "organization": "University of Waterloo, Waterloo, ON · Supervisor: Prof. Gennaro Notomista",
            "date": "Jan 2026 – Present",
            "sortDate": "2026-06",
            "kind": "experience",
            "isVolunteer": false,
            "inTimeline": true,
            "linkUrl": "https://www.erablab.com/people.html",
            "linkLabel": "ERAB Lab People Page",
            "bullets": [
                "Slothbot-W: Designing and building an IEEE-affiliated, solar-powered sensing robot deployed in the University of Waterloo plant growth facility to autonomously monitor plant and environmental health.",
                "Cloud Telemetry: Built a public Slothbot-W Live Dashboard streaming real-time environmental sensor data (gas, air quality, power, GPS, IMU) from the robot’s ESP32-S3 controller.",
                "Custom Hardware: Designed, soldered, and validated a custom sensor/power PCB integrating BME680, CCS811, SGP30, TSL2591, and dual INA260 power monitors with a solar charge controller and 3S8P Li-ion battery pack.",
                "Lab Collaboration: Hands-on work in ERAB Lab and RoboHub alongside faculty and graduate researchers on long-duration autonomous robotics."
            ]
        },
        {
            "id": "exp-circle-k",
            "title": "Part-Time Associate",
            "organization": "Circle K, Kitchener, Ontario, Canada",
            "date": "2025 – Present",
            "sortDate": "2025-11",
            "kind": "experience",
            "isVolunteer": false,
            "inTimeline": true,
            "bullets": [
                "Customer service, point-of-sale operations, and inventory coordination while pursuing graduate studies in Waterloo.",
                "Demonstrated reliable time management, teamwork, and clear communication in a fast-paced retail environment."
            ]
        },
        {
            "id": "exp-self-employed",
            "title": "Self-Employed — Robotics, Agri-Tech & Embedded IoT",
            "organization": "Independent Engineering Builds (Hardware, Firmware & Telemetry)",
            "date": "Jun 2024 – Aug 2025",
            "sortDate": "2025-07",
            "kind": "self-employed",
            "isVolunteer": false,
            "inTimeline": true,
            "bullets": [
                "Pruthvi Sahay V1–V3: Designed and iterated a smart farming robot platform with ESP32, soil moisture sensing, motorized actuation, and Android app telemetry.",
                "Untethered Self-Balancing Robot (ESP32-C3): Reverse-engineered UART control frames and built a browser-based Wi-Fi Web UI for untethered PID driving.",
                "Home Automation & Safety (2025): Built an embedded safety monitoring and fault-alerting IoT automation system."
            ]
        },
        {
            "id": "exp-tech-infinity",
            "title": "Computer Vision Intern — Autonomous Robotics",
            "organization": "Tech Infinity, Gandhinagar, Gujarat, India",
            "date": "Jan 2024 – Apr 2025",
            "sortDate": "2024-12",
            "kind": "experience",
            "isVolunteer": false,
            "inTimeline": true,
            "bullets": [
                "Perception: Developed and optimized real-time computer vision algorithms using OpenCV for autonomous robot navigation.",
                "Sensor Fusion: Integrated camera and IMU sensor data with AI-based perception models to improve robot decision-making.",
                "Mentorship: Taught junior students core concepts of IoT, automation, robotics, and microcontrollers (Arduino, ESP32), mentoring teams on autonomous systems, soldering, and hardware integration."
            ]
        },
        {
            "id": "exp-baps-volunteer",
            "title": "Volunteer Engineer & Robotics Builder — B.A.P.S. Gandhinagar Akshardham",
            "organization": "B.A.P.S. Swaminarayan Sanstha, Gandhinagar Akshardham, Gujarat (Bal Mandal & Cultural Events)",
            "date": "Volunteer · 2023 – 2025",
            "sortDate": "2024-09",
            "kind": "volunteer",
            "isVolunteer": true,
            "inTimeline": true,
            "bullets": [
                "\"VARNI\" Dance Robot (Bal Mandal): Engineered an autonomous choreographed dance robot for live children’s cultural performances at BAPS Gandhinagar Akshardham.",
                "\"Jal Jhilani Ekadashi Boat\" Wireless Transmitter: Built a custom RF transmitter and marine propulsion control system for ceremonial boat events at Akshardham.",
                "Automated Event Smoke Effect Hardware: Designed a relay-triggered synchronized stage smoke effect controller for Bal Mandal & kids productions.",
                "BAPS Interactive Quiz Web App (fun_quiz-baps): Built an interactive web quiz platform for BAPS youth programming."
            ]
        }
    ],
    "projects": [
        {
            "id": "slothbot-w",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-erab",
            "sortDate": "2026-06",
            "title": "Slothbot-W — Cloud-Connected Greenhouse Monitoring Robot",
            "badge": "ERAB Lab Research",
            "term": "Spring 2026",
            "context": "MEng Research Project, ERAB Lab, University of Waterloo (Prof. Gennaro Notomista)",
            "category": [
                "uwaterloo",
                "embedded"
            ],
            "description": "IEEE-affiliated, solar-powered, cable-suspended robot deployed in the UWaterloo plant growth facility. Features a custom ESP32-S3 sensor/power PCB (BME680, CCS811, SGP30, TSL2591, GPS, IMU, dual INA260 monitors, 3S8P Li-ion pack) streaming to a public live dashboard.",
            "tech": [
                "ESP32-S3",
                "Custom PCB",
                "Cloud Telemetry",
                "Solar Power",
                "Sensors"
            ],
            "videoId": "lRnDNFYcqHw",
            "githubUrl": null
        },
        {
            "id": "robomaster-hockey",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-meng",
            "sortDate": "2026-05",
            "title": "Hockey-Playing RoboMaster EP — Navigation & Manipulation",
            "badge": "ROS2 & Control",
            "term": "Spring 2026",
            "context": "Team Project (ECE 687) with Ahmed Elsaigh under Prof. Gennaro Notomista",
            "category": [
                "uwaterloo",
                "vision"
            ],
            "description": "ROS2 finite-state-machine controller for a DJI RoboMaster EP to autonomously retrieve a hockey stick, navigate to a puck, and shoot into a goal. Includes unicycle waypoint tracking, CLF-CBF-QP collision avoidance, and a custom arm kinematics simulator.",
            "tech": [
                "ROS2",
                "Python",
                "CLF-CBF-QP",
                "Kinematics",
                "RoboMaster EP"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/RobomasterEP_ROS2_ECE687_Spring-2026_Project"
        },
        {
            "id": "edge-ai-tinyml",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-meng",
            "sortDate": "2026-03",
            "title": "Edge AI: On-Device Image Classification on a Microcontroller",
            "badge": "TinyML & PCB",
            "term": "Winter 2026",
            "context": "Independent Research Project — \"Is Edge AI the Future?\"",
            "category": [
                "uwaterloo",
                "embedded"
            ],
            "description": "Designed and fabricated a custom PCB around the Seeed XIAO ESP32-S3 Sense (camera + OLED) for on-device TinyML inference. Trained and quantized two CNN tiers with TensorFlow/Edge Impulse achieving 98.8% and 97.6% accuracy with confidence-based adaptive inference.",
            "tech": [
                "Seeed XIAO ESP32-S3",
                "TensorFlow",
                "Edge Impulse",
                "KiCad",
                "C"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/Edge-AI-Image-Classification"
        },
        {
            "id": "madhav-hri",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-meng",
            "sortDate": "2026-04",
            "title": "Human-Robot Interaction: \"Madhav\" Desk-Robot Perception Study",
            "badge": "Social Robotics",
            "term": "Spring 2026",
            "context": "Independent Research Project (ECE 787) — Webots Simulation",
            "category": [
                "uwaterloo",
                "vision"
            ],
            "description": "Webots-simulated, within-participant HRI study (N=21) comparing expressive vs. minimal desk-robot behavior using validated RoSAS and Godspeed scales. Expressive behavior significantly increased perceived warmth and likeability and was preferred by 81% of participants.",
            "tech": [
                "Webots",
                "HRI Study",
                "RoSAS / Godspeed",
                "Python"
            ],
            "videoId": "BABmHJpLJek",
            "githubUrl": null
        },
        {
            "id": "untethered-self-balancer",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-self-employed",
            "sortDate": "2025-05",
            "title": "Untethered Web-Controlled Self-Balancing Robot (ESP32-C3)",
            "badge": "Control Systems",
            "term": "May 2025",
            "context": "Self-Employed Hardware Build · ESP32-C3 & UART Reverse Engineering",
            "category": [
                "embedded",
                "vision"
            ],
            "description": "Reverse-engineered UART control frames and integrated an ESP32-C3 Wi-Fi web controller onto a two-wheeled self-balancing robot for untethered browser driving and telemetry.",
            "tech": [
                "ESP32-C3",
                "UART Reverse Engineering",
                "Web UI",
                "PID"
            ],
            "videoId": "gpd6kpckJMI",
            "githubUrl": null
        },
        {
            "id": "pruthvi-sahay-v3",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-self-employed",
            "sortDate": "2025-02",
            "title": "Pruthvi Sahay V3.0 — Smart Farming Robot (SSIP Project)",
            "badge": "Agri-Robotics",
            "term": "2024 – 2025",
            "context": "Self-Employed / SSIP Agri-Robotics Platform",
            "category": [
                "embedded",
                "iot"
            ],
            "description": "Autonomous smart farming robot with IoT-based monitoring and Android app control. Integrates ESP32, soil moisture sensors, and actuators to automate irrigation and crop monitoring.",
            "tech": [
                "ESP32",
                "Android App",
                "IoT",
                "Soil Sensors",
                "C++"
            ],
            "videoId": "5QqZMxxporw",
            "githubUrl": "https://github.com/Tilak-TR10/2025_Pruthvi-Sahay-V3.0"
        },
        {
            "id": "maze-solving-pdpu",
            "highlighted": true,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2023-02",
            "title": "Maze-Solving Robot — PDPU Tech Fest",
            "badge": "Competition",
            "term": "2022 – 2023",
            "context": "PDPU Tech Fest Robotics Competition (During B.E.)",
            "category": [
                "vision",
                "embedded"
            ],
            "award": "1st Place — PDPU Tech Fest",
            "description": "Won 1st place in the PDPU Tech Fest Maze-Solving Robot competition by implementing LSFB, RSLB, Flood-fill, and A* algorithms for fastest-path autonomous maze traversal.",
            "tech": [
                "Flood-Fill",
                "A*",
                "LSFB / RSLB",
                "Arduino"
            ],
            "videoId": "R13Jf7-CJq0",
            "githubUrl": null
        },
        {
            "id": "esp-now-v2x",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-meng",
            "sortDate": "2025-11",
            "title": "ESP-NOW Wireless Testbed for Vehicular (V2V/V2I) Communication",
            "badge": "V2X Networking",
            "term": "Fall 2025",
            "context": "UWaterloo Mobile Systems Group 01 Project",
            "category": [
                "uwaterloo",
                "embedded"
            ],
            "description": "Low-cost V2X communication testbed using ESP32 modules (ESP-NOW protocol) as vehicle nodes and a Raspberry Pi as a Roadside Unit (RSU), benchmarked against WAVE/DSRC, LoRa, and MQTT on latency, range, power, and security.",
            "tech": [
                "ESP32",
                "ESP-NOW",
                "Raspberry Pi",
                "V2X",
                "Benchmarking"
            ],
            "videoId": null,
            "githubUrl": null
        },
        {
            "id": "rl-grid-world",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-meng",
            "sortDate": "2026-02",
            "title": "Reinforcement Learning for Grid-World Navigation",
            "badge": "Reinforcement Learning",
            "term": "Winter 2026",
            "context": "UWaterloo Team Project",
            "category": [
                "uwaterloo"
            ],
            "description": "Implemented and compared SARSA, Q-Learning, Expected SARSA, and TD(λ) agents on progressively harder maze environments, analyzing convergence speed, stability, and policy quality against BFS and A* search.",
            "tech": [
                "Python",
                "Q-Learning",
                "SARSA",
                "TD(λ)",
                "BFS / A*"
            ],
            "videoId": null,
            "githubUrl": null
        },
        {
            "id": "self-balancing-pid",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2023-04",
            "title": "Self-Balancing Robot Using Arduino with PID Control",
            "badge": "Control Systems",
            "term": "2023",
            "context": "B.E. Real-Time Feedback Stabilization",
            "category": [
                "embedded"
            ],
            "description": "Arduino-controlled self-balancing robot implementing a real-time PID control loop with IMU orientation feedback to dynamically adjust motor speeds and maintain upright balance.",
            "tech": [
                "Arduino",
                "PID Control",
                "IMU",
                "C++"
            ],
            "videoId": "gpd6kpckJMI",
            "githubUrl": null
        },
        {
            "id": "pruthvi-sahay-v1-2",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-self-employed",
            "sortDate": "2024-06",
            "title": "Prithvi Sahay Joystick Robot (V1–V2 Prototype)",
            "badge": "Agri-Robotics",
            "term": "Jun 2024",
            "context": "Self-Employed Field Actuation & Remote Control Iteration",
            "category": [
                "embedded",
                "iot"
            ],
            "description": "Earlier field-tested V1/V2 prototype of the Pruthvi Sahay agricultural platform featuring joystick teleoperation, motor driver actuation, and farm-control hardware experiments.",
            "tech": [
                "Embedded C",
                "Joystick Control",
                "Actuators",
                "Hardware"
            ],
            "videoId": "JvW3Hp0JyBk",
            "githubUrl": "https://github.com/Tilak-TR10/2024_Prithvi_Sahay_Joystick_Robot_V1-2"
        },
        {
            "id": "varni-dance-robot",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-baps-volunteer",
            "sortDate": "2024-08",
            "title": "\"VARNI\" Dance Robot for B.A.P.S.",
            "badge": "Cultural Robotics",
            "term": "Aug 2024",
            "context": "Volunteer Project — Bal Mandal, BAPS Gandhinagar Akshardham",
            "category": [
                "iot",
                "embedded"
            ],
            "description": "Built an autonomous robot programmed to perform synchronized, choreographed dance movements for cultural events at Bal Mandal, BAPS Gandhinagar Akshardham.",
            "tech": [
                "C++",
                "Servo Kinematics",
                "Motion Sequencing",
                "Robotics"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/2024_BAPS_Nilkanth-Varni-Robot"
        },
        {
            "id": "jal-jhilani-boat",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-baps-volunteer",
            "sortDate": "2024-09",
            "title": "\"Jal Jhilani Ekadashi Boat\" Wireless Transmitter for B.A.P.S.",
            "badge": "RF & Marine",
            "term": "Sep 2024",
            "context": "Volunteer Project — Ceremonial RC Boat, BAPS Gandhinagar Akshardham",
            "category": [
                "iot",
                "embedded"
            ],
            "description": "Designed and built a custom RF transmitter and marine propulsion control system for the ceremonial boat used during Jal Jhilani Ekadashi celebrations.",
            "tech": [
                "C++",
                "RF Transmitter",
                "Marine Hardware",
                "Embedded"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/Jal_Jirni_Transmitor_BAPS"
        },
        {
            "id": "hand-gesture-esp32",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2023-10",
            "title": "Hand Gesture Control OpenCV-Based Robot (ESP32)",
            "badge": "Computer Vision",
            "term": "Fall 2023",
            "context": "B.E. ML Hand-Gesture Teleoperation",
            "category": [
                "vision",
                "embedded"
            ],
            "description": "Built a mobile robot controlled wirelessly via OpenCV/ML-based real-time hand gesture recognition transmitted to an ESP32 controller for intuitive, non-contact operation.",
            "tech": [
                "OpenCV",
                "Python",
                "ESP32",
                "Machine Learning"
            ],
            "videoId": "RrxzERPzvwE",
            "githubUrl": null
        },
        {
            "id": "hand-tracking-servo",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2023-07",
            "title": "Hand Tracking Servo Control with OpenCV",
            "badge": "Computer Vision",
            "term": "2023",
            "context": "B.E. Real-Time Vision-to-Actuator Pipeline",
            "category": [
                "vision"
            ],
            "description": "Computer vision tracking prototype mapping live hand landmark coordinates from OpenCV directly onto pan/tilt servo angles in real time.",
            "tech": [
                "OpenCV",
                "Python",
                "Servo Control",
                "Serial"
            ],
            "videoId": "qzmv1p4lBtQ",
            "githubUrl": null
        },
        {
            "id": "surveillance-rpi5",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-tech-infinity",
            "sortDate": "2024-03",
            "title": "Surveillance Robot Using Raspberry Pi 5",
            "badge": "Embedded Vision",
            "term": "Spring 2024",
            "context": "Tech Infinity / B.E. Live Video Streaming & TellyOps Control",
            "category": [
                "vision",
                "embedded"
            ],
            "description": "Raspberry Pi 5 surveillance rover for real-time video monitoring, integrating \"TellyOps Twist Keyboard\" control for smooth drivetrain and camera operation.",
            "tech": [
                "Raspberry Pi 5",
                "Python",
                "TellyOps Twist",
                "Streaming"
            ],
            "videoId": "DPfzIaQ385M",
            "githubUrl": null
        },
        {
            "id": "line-following-opencv",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-tech-infinity",
            "sortDate": "2024-01",
            "title": "Line Following Robot Using OpenCV",
            "badge": "Computer Vision",
            "term": "Jan 2024",
            "context": "Tech Infinity Vision-Based Path Tracking",
            "category": [
                "vision"
            ],
            "description": "Autonomous robot using OpenCV real-time image thresholding, contour detection, and steering error estimation to detect and follow predefined tracks with precision.",
            "tech": [
                "OpenCV",
                "Python",
                "Image Processing",
                "Navigation"
            ],
            "videoId": "fgOO7rFT87U",
            "githubUrl": null
        },
        {
            "id": "line-following-arduino",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-diploma",
            "sortDate": "2019-10",
            "title": "Simple Line-Following Mobile Robot (Arduino Prototyping)",
            "badge": "Embedded Nav",
            "term": "2019",
            "context": "Diploma IR Array Prototyping Platform",
            "category": [
                "embedded"
            ],
            "description": "Hardware prototyping platform for closed-loop line following using Arduino and infrared sensor arrays for rapid calibration and motor control.",
            "tech": [
                "Arduino",
                "IR Sensors",
                "C++",
                "Motor Control"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/Simple-Line-Following-Mobile-Robot-Arduino-Prototyping-"
        },
        {
            "id": "path-finder-gtu",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2022-11",
            "title": "Autonomous Obstacle-Avoiding Path Finder Robot",
            "badge": "Competition",
            "term": "2022 – 2023",
            "context": "GTU-Central Techfest University-Level Competition (During B.E.)",
            "category": [
                "embedded",
                "vision"
            ],
            "award": "4th Place — GTU-Central Techfest",
            "description": "University-level competition robot built for autonomous obstacle avoidance and shortest-path navigation through unknown grid arenas.",
            "tech": [
                "C++",
                "Path Planning",
                "Ultrasonic",
                "Arduino"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/Autonomous-Obstacle-Avoiding-Mobile-Robot-Pathfinder-"
        },
        {
            "id": "maze-runner-lakshya",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2023-01",
            "title": "Maze Runner Competition Robot — Lakshya Fest",
            "badge": "Competition",
            "term": "2022 – 2023",
            "context": "L.D. College of Engineering, Ahmedabad (During B.E.)",
            "category": [
                "embedded",
                "vision"
            ],
            "award": "2nd Place — Lakshya Fest",
            "description": "Precision high-speed maze-runner mobile robot engineered for Lakshya Fest at L.D. College of Engineering, earning 2nd place.",
            "tech": [
                "Navigation",
                "PID Steering",
                "Sensors",
                "C++"
            ],
            "videoId": "_H9DxxHeG_Y",
            "githubUrl": null
        },
        {
            "id": "home-automation-google",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2022-03",
            "title": "Home Automation Using AI Google Assistant",
            "badge": "IoT & Voice",
            "term": "2022",
            "context": "B.E. Voice-Activated Smart Appliance Control",
            "category": [
                "iot"
            ],
            "description": "Smart home automation system enabling seamless voice-activated control of household appliances via Google Assistant and cloud IoT triggers.",
            "tech": [
                "Google Assistant",
                "IoT",
                "ESP32 / NodeMCU",
                "Cloud"
            ],
            "videoId": "TaC9ipbxV9w",
            "githubUrl": null
        },
        {
            "id": "home-automation-safety",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-self-employed",
            "sortDate": "2025-07",
            "title": "Home Automation and Safety System",
            "badge": "IoT & Safety",
            "term": "Jul 2025",
            "context": "Self-Employed Automated Home Safety & Control",
            "category": [
                "iot",
                "embedded"
            ],
            "description": "Embedded home automation and safety monitoring platform with automated fault alerts and remote appliance control.",
            "tech": [
                "C++",
                "IoT",
                "Safety Sensors",
                "Embedded"
            ],
            "videoId": "kSHqgMjTPVk",
            "githubUrl": "https://github.com/Tilak-TR10/2025_Home-Automation-And-Security"
        },
        {
            "id": "smart-public-lighting",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-be",
            "sortDate": "2022-09",
            "title": "Smart Public Lighting Using ESP32 (Smart India Hackathon)",
            "badge": "IoT Cloud",
            "term": "2022 – 2023",
            "context": "Smart India Hackathon & Arduino Cloud (During B.E.)",
            "category": [
                "iot",
                "embedded"
            ],
            "award": "3rd Place — Azadi Ka Amrit Mahotsav Hackathon 2022",
            "description": "ESP32-based, internet-controlled smart public street-lighting platform built with Arduino Cloud for remote scheduling, fault monitoring, and energy optimization.",
            "tech": [
                "ESP32",
                "Arduino Cloud",
                "C++",
                "IoT"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/iot-home-automation-arduino-cloud"
        },
        {
            "id": "diploma-home-security",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-diploma",
            "sortDate": "2021-05",
            "title": "IoT Smart Home Security & Automation System (Diploma Project)",
            "badge": "IoT & Security",
            "term": "May 2021",
            "context": "Diploma of Engineering Capstone Project",
            "category": [
                "iot",
                "embedded"
            ],
            "description": "Capstone IoT smart home security and safety automation suite featuring sensor alerts, relay appliance control, and mobile monitoring.",
            "tech": [
                "C++",
                "IoT Security",
                "Microcontrollers",
                "Sensors"
            ],
            "videoId": "Tw8kb3kqW2Q",
            "githubUrl": "https://github.com/Tilak-TR10/-IoT-Smart-Home-Security-Automation-System-Diploma-of-Engineering-Project"
        },
        {
            "id": "cortana-voice-automation",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "edu-diploma",
            "sortDate": "2020-07",
            "title": "Voice-Controlled Home Automation Interface (Cortana Integration)",
            "badge": "Voice & IoT",
            "term": "2020",
            "context": "Diploma / Lockdown Hardware & Voice Interface Build",
            "category": [
                "iot"
            ],
            "description": "Custom desktop-to-microcontroller voice command bridge integrating Windows Cortana with physical room appliance relays.",
            "tech": [
                "Cortana",
                "Voice Interface",
                "Serial / IoT",
                "Hardware"
            ],
            "videoId": "cbXy2bDr4v0",
            "githubUrl": "https://github.com/Tilak-TR10/Voice-Controlled-Home-Automation-Interface-Cortana-Integration-"
        },
        {
            "id": "baps-smoke-effect",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-baps-volunteer",
            "sortDate": "2024-10",
            "title": "Automated Event Smoke Effect Hardware — BAPS Akshardham",
            "badge": "Event Hardware",
            "term": "Oct 2024",
            "context": "Volunteer Production — Kids Event, BAPS Gandhinagar Akshardham",
            "category": [
                "iot",
                "embedded"
            ],
            "description": "Custom triggered hardware module for synchronized stage smoke effects deployed during live children’s cultural programming.",
            "tech": [
                "Embedded Trigger",
                "Relays",
                "Stage Hardware"
            ],
            "videoId": "u_6tTm1v9X4",
            "githubUrl": null
        },
        {
            "id": "drone-demo-and-web",
            "highlighted": false,
            "inElaboratedTimeline": true,
            "timelineSlot": "exp-baps-volunteer",
            "sortDate": "2025-08",
            "title": "Drone Demo & BAPS Interactive Quiz Web App",
            "badge": "Flight & Web",
            "term": "Aug 2025",
            "context": "Volunteer Community Web Engineering (BAPS) & Drone Flight Testing",
            "category": [
                "iot"
            ],
            "description": "Published Drone Demo repository alongside interactive JavaScript web engineering for the BAPS community quiz platform (fun_quiz-baps) and this portfolio site.",
            "tech": [
                "Drones",
                "JavaScript",
                "HTML / CSS",
                "GitHub"
            ],
            "videoId": null,
            "githubUrl": "https://github.com/Tilak-TR10/Drone-Demo"
        }
    ],
    "education": [
        {
            "id": "edu-meng",
            "degree": "Master of Engineering, Electrical & Computer Engineering",
            "shortLabel": "MEng ECE @ UWaterloo",
            "year": "Sep 2025 – Jan 2027",
            "startDate": "2025-09",
            "endDate": "2027-01",
            "inTimeline": true,
            "school": "University of Waterloo, Waterloo, ON · Focus: AI, Robotics & Embedded Systems",
            "gpa": "GPA: 86.14",
            "courses": [
                "ECE 606: Algorithm Design & Analysis",
                "ECE 655: Mobile Systems & Protocols",
                "ECE 657A: Foundations of AI",
                "ECE 657D: Neural Networks & Deep Learning",
                "ECE 687: Robot Dynamics & Control",
                "ECE 787: Social Robotics",
                "ECE 699A: MEng Research Project"
            ]
        },
        {
            "id": "edu-be",
            "degree": "Bachelor of Engineering, Computer Engineering",
            "shortLabel": "B.E. Computer Eng",
            "year": "Aug 2021 – May 2024",
            "startDate": "2021-08",
            "endDate": "2024-05",
            "inTimeline": true,
            "school": "Shree Swaminarayan Institute of Technology, Gujarat, India",
            "gpa": "CGPA: 8.78 / 10",
            "courses": []
        },
        {
            "id": "edu-diploma",
            "degree": "Diploma of Engineering, Computer Engineering",
            "shortLabel": "Diploma Computer Eng",
            "year": "Aug 2018 – Jun 2021",
            "startDate": "2018-08",
            "endDate": "2021-06",
            "inTimeline": true,
            "school": "Shree Swaminarayan Polytechnic, Gujarat, India",
            "gpa": "CGPA: 9.28 / 10",
            "courses": []
        }
    ],
    "awards": [
        {
            "id": "award-pdpu",
            "rank": "1st Place",
            "date": "Feb 2023",
            "sortDate": "2023-02",
            "projectId": "maze-solving-pdpu",
            "inTimeline": true,
            "title": "PDPU Tech Fest Maze-Solving Robot",
            "desc": "Won 1st place in the Maze-Solving Robot competition using LSFB, RSLB, Flood-fill, and A* algorithms."
        },
        {
            "id": "award-lakshya",
            "rank": "2nd Place",
            "date": "Jan 2023",
            "sortDate": "2023-01",
            "projectId": "maze-runner-lakshya",
            "inTimeline": true,
            "title": "Lakshya Fest — Maze Runner Robot",
            "desc": "Awarded 2nd place at L.D. College of Engineering, Ahmedabad for autonomous maze navigation."
        },
        {
            "id": "award-ssip",
            "rank": "3rd Place",
            "date": "Sep 2022",
            "sortDate": "2022-09",
            "projectId": "smart-public-lighting",
            "inTimeline": true,
            "title": "Azadi Ka Amrit Mahotsav Hackathon 2022",
            "desc": "State-level, 38-hour SSIP Cell hackathon for an industrial problem-statement robotics/IoT solution."
        },
        {
            "id": "award-gtu",
            "rank": "4th Place",
            "date": "Nov 2022",
            "sortDate": "2022-11",
            "projectId": "path-finder-gtu",
            "inTimeline": true,
            "title": "GTU-Central Techfest \"Path Finder Robot\"",
            "desc": "University-level autonomous path-finding robotics competition."
        }
    ],
    "skills": [
        {
            "id": "skill-lang",
            "category": "Programming Languages",
            "items": [
                "Python",
                "C++",
                "C#",
                "MATLAB"
            ]
        },
        {
            "id": "skill-ai",
            "category": "AI & Machine Learning",
            "items": [
                "TensorFlow",
                "PyTorch",
                "OpenCV",
                "TinyML / Edge Impulse",
                "Reinforcement Learning"
            ]
        },
        {
            "id": "skill-robotics",
            "category": "Robotics & Control",
            "items": [
                "ROS2",
                "Control Barrier Functions (CBF/CLF)",
                "Kinematics & Motion Planning",
                "Webots",
                "Gazebo"
            ]
        },
        {
            "id": "skill-hw",
            "category": "Hardware & Embedded",
            "items": [
                "ESP32 / ESP32-S3",
                "Arduino",
                "Raspberry Pi",
                "STM32",
                "DJI RoboMaster EP",
                "RTOS",
                "I2C / UART",
                "PCB Design (KiCad, Fusion360)"
            ]
        },
        {
            "id": "skill-cloud",
            "category": "Cloud & IoT",
            "items": [
                "IoT-Cloud Dashboards",
                "MQTT",
                "ESP-NOW",
                "Edge Impulse BYOM"
            ]
        },
        {
            "id": "skill-devops",
            "category": "DevOps & Engineering Tools",
            "items": [
                "Docker",
                "Portainer",
                "Git / GitHub / GitLab",
                "Arduino IDE",
                "LaTeX (Overleaf)"
            ]
        }
    ],
    "contact": {
        "email": "t2raval@uwaterloo.ca",
        "linkedinUrl": "https://www.linkedin.com/in/tilak-tr10",
        "linkedinLabel": "linkedin.com/in/tilak-tr10",
        "githubUrl": "https://github.com/Tilak-TR10",
        "githubLabel": "github.com/Tilak-TR10",
        "youtubeUrl": "https://www.youtube.com/@TilakRaval",
        "youtubeLabel": "@TilakRaval",
        "labUrl": "https://www.erablab.com/people.html",
        "labLabel": "erablab.com/people.html"
    },
    "draftSchemaVersion": 3
};
