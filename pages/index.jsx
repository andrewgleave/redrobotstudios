import { colord } from "colord";
import { useState } from "react";
import Meta from "../components/Meta";
import Card from "../components/Card";
import ImageView, { PageDots } from "../components/ImageView";
import Wind from "../components/Wind";
import styles from "../styles/Home.module.css";

const makeGradient = (
  top,
  bottom = null,
  deg = 180,
  rotation = 5,
  darken = 0.1,
) => {
  if (bottom === null) {
    bottom = colord(top).darken(darken).rotate(rotation).toRgbString();
  }
  return `${top} linear-gradient(${deg}deg, ${top} 0%, ${bottom} 100%)`;
};

const Projects = [
  {
    name: "Lumatta",
    description:
      "Home Screen widgets for your favourite quotes. Add your own or import them from X.",
    link: "https://apps.apple.com/gb/app/lumatta/id6740705796",
    images: [
      { src: "/images/lumatta.png", width: 704, height: 576 },
      {
        src: "/images/previews/lumatta-quotes.jpg",
        alt: "Saved quotes in the Lumatta app",
      },
      {
        src: "/images/previews/lumatta-ipad-3.jpg",
        alt: "Importing a post from X with the Share sheet",
      },
    ],
    background: "#ffffff",
    keywords: ["SwiftUI", "Go"],
  },
  {
    name: "Videval",
    description:
      "Create workflows to analyse video and compare alignment between humans and multi-modal LLMs.",
    images: [
      {
        src: "/images/videval-workflow.png",
        alt: "A video connected to a set of instructions in Videval",
      },
      {
        src: "/images/previews/videval-annotate.jpg",
        alt: "Annotating a clip from Big Buck Bunny with timed codes",
      },
      {
        src: "/images/previews/videval-agreement.jpg",
        alt: "Agreement scores between a person's annotation and the model",
      },
    ],
    keywords: ["Electron", "React", "TypeScript", "Gemini"],
  },
  {
    name: "Night onCall Platform",
    description:
      "Manage simulated patient encounters for medical students about to start work as doctors.",
    link: "https://nightoncall.mcw.edu",
    background: makeGradient("#14b8a6", "#129aa1"),
    image: {
      src: "/images/noc.svg",
      width: 76,
      height: 100,
    },
    keywords: ["Python", "Django", "OpenAI", "Tailwind", "Docker"],
  },
  {
    name: "SnipRSS",
    description:
      "A browser extension for saving articles to an RSS feed, even from sites that don't have one.",
    image: {
      src: "/images/snip.svg",
      width: 208,
      height: 57,
    },
    link: "https://sniprss.com",
    background: makeGradient("#3b82f6"),
    keywords: ["Go", "Browser Extensions", "SQLite", "Docker"],
  },
  {
    name: "FlipRSS",
    description: "Personalised email newsletters powered by RSS and Mailchimp.",
    image: {
      src: "/images/flip.svg",
      width: 208,
      height: 68,
    },
    link: "https://fliprss.com",
    background: makeGradient("#2f84ba", "#ac0096"),
    keywords: ["Python", "Django", "React", "Tailwind"],
  },
  {
    name: "Yardstik",
    description: "Simple distance measurement on Apple Watch.",
    images: [
      { src: "/images/yardstik-watch.png", width: 143, height: 240 },
      {
        src: "/images/previews/yardstik-measuring.png",
        alt: "Measuring 428 metres on Apple Watch",
      },
      {
        src: "/images/previews/yardstik-map.png",
        alt: "A measured route on a map",
      },
    ],
    link: "https://apps.apple.com/gb/app/yardstik/id1491400979",
    background: makeGradient("#fee979", "#fdd047"),
    keywords: ["Swift", "SwiftUI"],
  },
  // {
  //   name: "Jobpo.st",
  //   description: "Turn a job advert into a card to share on social media.",
  //   link: "https://jobpo.st",
  //   image: {
  //     src: "/images/jobpost.svg",
  //     width: 176,
  //     height: 49,
  //   },
  //   background: makeGradient("#374151"),
  //   keywords: ["Next.js", "React", "Tailwind", "Framer"],
  // },
  {
    name: "University of British Columbia",
    description:
      "EDI, MDI and ECHEQ platforms to help evaluate child development across Canada.",
    image: {
      src: "/images/ubc.svg",
      width: 128,
      height: 128,
    },
    background: makeGradient("#1e40af"),
    link: "https://earlylearning.ubc.ca/monitoring-system/mdi/mdi-overview/",
    keywords: ["Python", "Django", "Redis", "Postgres"],
  },
  {
    name: "Slidecraft",
    description: "Create and share rich online presentations (Retired).",
    image: {
      src: "/images/slidecraft.svg",
      width: 224,
      height: 43,
    },
    background: makeGradient("#132557", "#0f172a"),
    link: "https://vimeo.com/240399357",
    keywords: ["Go", "React", "Redis", "Postgres"],
  },
  {
    name: "Django Gigs",
    description:
      "A job board for Django and Python developers, active from 2008 to 2025.",
    image: {
      src: "/images/djangogigs.svg",
      width: 112,
      height: 98,
    },
    background: makeGradient("#a3e635"),
    link: "https://djangogigs.com",
    keywords: ["Python", "Django", "Redis", "Postgres"],
  },
];

const InProgress = [
  {
    name: "CaseReps",
    description:
      "Practise consultations by voice with a simulated patient, then debrief with a tutor.",
    image: {
      src: "/images/previews/casereps.jpg",
      alt: "A glowing green character with a gentle smile",
    },
    keywords: ["SwiftUI", "LiveKit", "Python", "OpenAI"],
  },
];

const FunAndPrototypes = [
  {
    name: "Kappy Safari",
    description: "A quiet room game for kids. Stay quiet or they'll run away!",
    link: "/kappy/pixel/index.html",
    images: [
      { preview: <div className={styles.meadow} /> },
      {
        src: "/images/previews/kappy-snowy.png",
        alt: "A snowy capybara in a scarf and a sleepy one in a nightcap by a hot spring",
      },
      {
        src: "/images/previews/kappy-night.png",
        alt: "Rainbow, golden and royal capybaras in a meadow at night",
      },
    ],
    keywords: ["TypeScript", "Phaser"],
  },
  {
    name: "Ocarino",
    description:
      "School newsletters on your phone with smart dates so you never miss a thing.",
    image: {
      src: "/images/ocarino-dates.png",
      alt: "Adding the start of term to a calendar from a school newsletter",
    },
    keywords: ["TanStack", "Supabase", "Tailwind", "Gemini"],
  },
  {
    name: "Turbulence",
    description: "Visualise the wind on iPhone, Apple Watch and Mac.",
    preview: <Wind />,
    keywords: ["Swift", "Metal", "WeatherKit", "RealityKit"],
  },
  // {
  //   name: "Year 9 Maths",
  //   description:
  //     "Answer maths questions to earn laps of the Isle of Man TT course. The more you get right, the faster the bikes.",
  //   image: {
  //     src: "/images/year9-maths.jpg",
  //     alt: "A motorbike crossing the start line on Glencrutchery Road",
  //   },
  //   link: "/year9-maths/index.html",
  //   keywords: ["JavaScript", "Three.js"],
  // },
  {
    name: "Architecturalise",
    description:
      "Create 3D models of interior spaces annotated with measurements, fixtures and fittings.",
    images: [
      {
        src: "/images/architecturalise.svg",
        alt: "An example floor plan with room dimensions",
      },
      {
        src: "/images/previews/architecturalise-model.jpg",
        alt: "A 3D model of a scanned house with its fixtures",
      },
      {
        src: "/images/previews/architecturalise-room.jpg",
        alt: "A 3D model of a single scanned room",
      },
    ],
    keywords: ["Swift", "RoomPlan", "RealityKit", "SAM 3", "CoreAI"],
    details: [
      "Architecturalise scans each room and stitches them together while capturing photos. It uses a SAM 3 on-device model via CoreAI to identify, capture and place switches, sockets and radiators, and traces pipes and cables along the walls.",
      "The app assembles the rooms into a flat floor plan projection for each storey with measurements as well as a full 3D rendering of the full environment.",
    ],
  },
  // {
  //   name: "Ramble Notes",
  //   description:
  //     "Record a voice note and get a transcript and a short summary of what you said.",
  //   image: {
  //     src: "/images/ramble-notes.svg",
  //     width: 176,
  //     height: 49,
  //   },
  //   background: makeGradient("#f8fafc", "#e2e8f0", 180),
  //   keywords: ["SwiftUI", "Python", "GPT-4o"],
  // },
];

const Links = [
  { name: "GitHub", link: "https://github.com/andrewgleave" },
  { name: "Twitter", link: "https://twitter.com/andrewgleave" },
  { name: "Email", link: "mailto:andrew@redrobotstudios.com?subject=Hello" },
  { name: "Privacy", link: "/privacy" },
];

// a project has one image, or images to page through
function ProjectMedia({ project, page, onPageChange }) {
  const { image, images, preview } = project;
  if (preview) return preview;
  return (
    <ImageView
      images={images ?? [image]}
      index={page}
      onIndexChange={onPageChange}
    />
  );
}

function ProjectSummary({ project }) {
  const { name, description, keywords } = project;
  return (
    <div className="flex flex-col flex-1 p-6">
      <h3 className="text-xl font-medium">{name}</h3>
      <p className="flex-1 mt-2">{description}</p>
      <p className="mt-3 text-sm">{keywords.join(" · ")}</p>
    </div>
  );
}

function ProjectDetails({ project }) {
  const { details, keywords } = project;
  return (
    <div className="pt-2">
      {details.map((paragraph) => (
        <p key={paragraph} className="mt-4 text-[17px] leading-snug">
          {paragraph}
        </p>
      ))}
      <p className="mt-6 text-sm text-slate-500">{keywords.join(" · ")}</p>
    </div>
  );
}

function ProjectCard({ project, expanded, onExpandedChange }) {
  const { name, link, background } = project;
  const [page, setPage] = useState(0);
  const media = (
    <ProjectMedia project={project} page={page} onPageChange={setPage} />
  );
  const dots = (
    <PageDots
      count={project.images?.length ?? 0}
      index={page}
      onSelect={setPage}
    />
  );

  if (project.details) {
    return (
      <Card
        isExpanded={expanded}
        onExpandedChange={onExpandedChange}
        title={name}
        media={media}
        mediaStyle={{ background }}
        mediaOverlay={dots}
        detail={<ProjectDetails project={project} />}
      >
        <ProjectSummary project={project} />
      </Card>
    );
  }

  const Frame = link ? "a" : "div";
  return (
    <article className="flex flex-col shadow-xs rounded-xl overflow-hidden bg-slate-50 text-slate-900">
      <div className="relative">
        <Frame
          href={link}
          aria-label={link ? name : undefined}
          style={{ background }}
          className="flex aspect-[11/9] items-center justify-center overflow-hidden focus-visible:outline-offset-[-4px]"
        >
          {media}
        </Frame>
        {dots}
      </div>
      <ProjectSummary project={project} />
    </article>
  );
}

function ProjectGrid({ projects, expanded, onExpandedChange }) {
  return (
    <div className="grid md:grid-cols-2 gap-x-8 gap-y-12">
      {projects.map((project) => (
        <ProjectCard
          project={project}
          expanded={expanded === project.name}
          onExpandedChange={(open) =>
            onExpandedChange(open ? project.name : null)
          }
          key={project.name}
        />
      ))}
    </div>
  );
}

export default function Home() {
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="pb-32 bg-white">
      <Meta
        title="Red Robot Studios - Andrew Gleave - Software Engineer"
        description="Andrew Gleave, software engineer on the Isle of Man. Some of my work and a few things I've made for fun."
        path="/"
      />
      <header className="sticky h-14 top-0 z-10 backdrop-blur-md bg-white/90 flex items-center justify-center">
        <img
          src="/images/icon.svg"
          className="h-6"
          height={24}
          width={24}
          alt=""
        />
        <h1 className="text-xl text-gray-900 font-medium tracking-tight text-center ml-3">
          Red Robot Studios
        </h1>
      </header>

      <main className="max-w-md md:max-w-3xl mx-auto mt-18 px-4">
        <div className="mb-20">
          <h2 className="font-semibold text-lg">
            Red Robot Studios is Andrew Gleave
          </h2>
          <p className="mt-4">
            I am a software engineer and live on the Isle of Man with my family.
          </p>
          <p className="mt-2">
            Over the last 20 years I've worked with everyone from small startups
            to universities.
          </p>
          <p className="mt-2">
            I also build my own SaaS products, many{" "}
            <a
              href="#fun-and-prototypes"
              className="underline underline-offset-2 hover:text-red-600"
            >
              prototypes and experiments
            </a>{" "}
            - some of which are here.
          </p>
          <p className="mt-2">
            I'm interested in software engineering, startups, HCI, UX and
            interface design, ML/AI, running and reading.
          </p>
          <p className="mt-2">
            The most impactful book I have read is The Beginning of Infinity by
            David Deutsch.
          </p>
        </div>

        <ProjectGrid
          projects={Projects}
          expanded={expanded}
          onExpandedChange={setExpanded}
        />

        <section id="in-progress" className="mt-20 scroll-mt-24">
          <h2 className="font-semibold text-lg mb-8">In Progress</h2>
          <ProjectGrid
            projects={InProgress}
            expanded={expanded}
            onExpandedChange={setExpanded}
          />
        </section>

        <section id="fun-and-prototypes" className="mt-20 scroll-mt-24">
          <h2 className="font-semibold text-lg mb-8">
            Experiments, Fun &amp; Prototypes
          </h2>
          <ProjectGrid
            projects={FunAndPrototypes}
            expanded={expanded}
            onExpandedChange={setExpanded}
          />
        </section>

        <footer className="mt-12">
          <ul className="text-base">
            {Links.map((link) => (
              <li key={link.name} className="text-gray-900">
                <a
                  href={link.link}
                  rel="noopener noreferrer"
                  className="hover:text-red-600 hover:underline"
                >
                  {link.name}
                </a>
              </li>
            ))}
          </ul>
        </footer>
      </main>
    </div>
  );
}
