const mongoose = require("mongoose");

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log("Connected to MongoDB");
});

const techNodeSchema = new mongoose.Schema({
  name: String,
  description: String,
  image: String,
  link: String,
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

const linkedServiceSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  username: {
    type: String,
    required: true
  },
  hidden: {
    type: Boolean,
    default: true,
  },
  service: {
    type: String,
    required: true
  }, // Google, GitHub, etc.
  email: {
    type: String,
  },
  profileImage: {
    type: String,
  }
});

const userSchema = new mongoose.Schema({
  username: String,
  auth: {
    email: String,
    password: String,
    emailVerified: {
        type: Boolean,
        default: false
    }
  },
  bio: {
    type: String,
    default: "Hello, I am using CodingBuddy!"
  },
  linkedServices: [linkedServiceSchema],
  techStack: [techNodeSchema],
  profileImage: {
    type: String,
    default: "default-profile.png"
  },
});

const TechNode = mongoose.model("TechNode", techNodeSchema);
const User = mongoose.model("User", userSchema);
const LinkedService = mongoose.model("LinkedService", linkedServiceSchema);

module.exports = {
  TechNode,
  User,
  LinkedService,
};

const seedData = async () => {
  const techData = [
    {
      name: "JavaScript",
      description: "A versatile, prototype‑based language powering modern web browsers, V8‑based servers, and embedded runtimes.",
      image: "https://upload.wikimedia.org/wikipedia/commons/6/6a/JavaScript-logo.png",
      link:   "https://developer.mozilla.org/en-US/docs/Web/JavaScript"
    },
    {
      name: "Python",
      description: "A high‑level, dynamic language geared toward readability and rapid development across scientific, web, and automation use cases.",
      image: "https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg",
      link:   "https://www.python.org/"
    },
    {
      name: "React",
      description: "A declarative JavaScript UI library for building component‑based user interfaces.",
      image: "https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg",
      link:   "https://reactjs.org/"
    },
    {
      name: "Angular",
      description: "A full‑featured TypeScript‑based web application framework maintained by Google.",
      image: "https://upload.wikimedia.org/wikipedia/commons/c/cf/Angular_full_color_logo.svg",
      link:   "https://angular.dev/"
    },
    {
      name: "Vue.js",
      description: "An approachable and performant progressive JavaScript framework for building UIs.",
      image: "https://upload.wikimedia.org/wikipedia/commons/9/95/Vue.png",
      link:   "https://vuejs.org/"
    },
    {
      name: "Rust",
      description: "A systems programming language focused on safety and concurrency without a garbage collector.",
      image: "https://upload.wikimedia.org/wikipedia/commons/d/d5/Rust_programming_language_black_logo.svg",
      link:   "https://www.rust-lang.org/"
    },
    {
      name: "C#",
      description: "A modern, object‑oriented language designed for building cross‑platform apps on .NET.",
      image: "https://upload.wikimedia.org/wikipedia/commons/4/4f/Csharp_Logo.png",
      link:   "https://learn.microsoft.com/en-us/dotnet/csharp/"
    },
    {
      name: "Kotlin",
      description: "A concise, expressive language by JetBrains for Android, server and multiplatform development.",
      image: "https://upload.wikimedia.org/wikipedia/commons/7/74/Kotlin_Full_Color_Logo_Mark_RGB.png",
      link:   "https://kotlinlang.org/"
    },
    {
      name: "Flutter",
      description: "A UI toolkit from Google for building natively compiled cross‑platform apps from one codebase.",
      image: "https://upload.wikimedia.org/wikipedia/commons/1/17/Google-flutter-logo.svg",
      link:   "https://flutter.dev/"
    },
    {
      name: "Docker",
      description: "An open‑source platform for developing, packaging, and running applications in containers.",
      image: "https://upload.wikimedia.org/wikipedia/commons/4/4e/Docker_%28container_engine%29_logo.png",
      link:   "https://docs.docker.com/"
    },
    {
      name: "Kubernetes",
      description: "A container orchestration system for automating deployment, scaling, and management.",
      image: "https://upload.wikimedia.org/wikipedia/commons/3/39/Kubernetes_logo_without_workmark.svg",
      link:   "https://kubernetes.io/"
    },
    {
      name: "Go",
      description: "An open‑source, statically typed language by Google for building fast and scalable backend systems.",
      image: "https://upload.wikimedia.org/wikipedia/commons/0/05/Go_Logo_Blue.svg",
      link:   "https://go.dev/"
    },
    {
      name: "Swift",
      description: "A fast, powerful language from Apple for building iOS, macOS, and server apps.",
      image: "https://upload.wikimedia.org/wikipedia/commons/7/77/Swift_logo.svg",
      link:   "https://swift.org/"
    },
    {
      name: "TypeScript",
      description: "A typed superset of JavaScript that compiles to clean, idiomatic JS.",
      image: "https://upload.wikimedia.org/wikipedia/commons/4/4c/Typescript_logo_2020.svg",
      link:   "https://www.typescriptlang.org/"
    },
    {
      name: "Node.js",
      description: "A runtime for executing JavaScript on the server side, built on Chrome’s V8 engine.",
      image: "https://upload.wikimedia.org/wikipedia/commons/d/d9/Node.js_logo.svg",
      link:   "https://nodejs.org/"
    },
    {
      name: "PostgreSQL",
      description: "A powerful, open‑source object‑relational database with advanced SQL features.",
      image: "https://upload.wikimedia.org/wikipedia/commons/2/29/Postgresql_elephant.svg",
      link:   "https://www.postgresql.org/"
    },
    {
      name: "MongoDB",
      description: "A leading document‑oriented NoSQL database known for horizontal scaling and agility.",
      image: "https://upload.wikimedia.org/wikipedia/en/4/45/Mongodb.svg",
      link:   "https://www.mongodb.com/"
    },
    {
      name: "GraphQL",
      description: "A query language for APIs and runtime for executing data fetches, developed by Facebook.",
      image: "https://upload.wikimedia.org/wikipedia/commons/1/17/GraphQL_Logo.svg",
      link:   "https://graphql.org/"
    },
    {
      name: "Amazon Web Services (AWS)",
      description: "A comprehensive suite of cloud computing services powering hundreds of global platforms.",
      image: "https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg",
      link:   "https://aws.amazon.com/"
    },
    {
      name: "Redis",
      description: "An in‑memory data structure store, used as DB, cache and message broker.",
      image: "https://upload.wikimedia.org/wikipedia/en/6/6b/Redis_Logo.svg",
      link:   "https://redis.io/"
    }
  ];

  for (const tech of techData) {
    const existingTech = await TechNode.findOne({ name: tech.name });
    if (!existingTech) {
      await new TechNode(tech).save();
    }
  }
};


seedData()