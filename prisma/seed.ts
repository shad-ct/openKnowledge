import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const worksToSeed = [
  {
    title: "The Structure of Scientific Revolutions",
    subtitle: "50th Anniversary Edition",
    description: "A landmark in intellectual history which has written the vocabulary for much of our contemporary discussion of the history of science.",
    abstract: "Thomas S. Kuhn's classic book introduced the concept of the 'paradigm shift', arguing that scientific progress is not a gradual accumulation of knowledge, but rather a series of peaceful interludes punctuated by violent intellectual revolutions.",
    type: "BOOK",
    publicationDate: new Date("1962-10-17"),
    language: "en",
    publisher: "University of Chicago Press",
    isbn: "9780226458113",
    openAccess: false,
    coverUrl: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=300",
    citationCount: 92384,
    authors: [
      {
        name: "Thomas S. Kuhn",
        bio: "Thomas Samuel Kuhn was an American historian, physicist, and philosopher of science whose controversial 1962 book The Structure of Scientific Revolutions was influential in both academic and popular circles.",
      }
    ],
    topics: ["Philosophy of Science", "History of Science", "Paradigm Shifts", "Epistemology"],
    categories: ["Philosophy", "History"],
    accessLocations: [
      {
        source: "Publisher Page",
        url: "https://press.uchicago.edu/ucp/books/book/chicago/S/bo13179744.html",
        type: "PUBLISHER",
        isOpenAccess: false,
      }
    ]
  },
  {
    title: "A Brief History of Time",
    subtitle: "From the Big Bang to Black Holes",
    description: "Stephen Hawking's bestseller is a landmark volume in scientific writing by one of the great minds of our time.",
    abstract: "Hawking writes about the structure, origin, development and eventual fate of the universe, which is the object of study of astronomy and modern physics. He talks about basic concepts like space and time, basic building blocks that make up the universe (such as quarks) and the fundamental forces that govern it (such as gravity).",
    type: "BOOK",
    publicationDate: new Date("1988-04-01"),
    language: "en",
    publisher: "Bantam Books",
    isbn: "9780553380163",
    openAccess: false,
    coverUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=300",
    citationCount: 45210,
    authors: [
      {
        name: "Stephen Hawking",
        bio: "Stephen William Hawking was an English theoretical physicist, cosmologist, and author who was director of research at the Centre for Theoretical Cosmology at the University of Cambridge.",
      }
    ],
    topics: ["Cosmology", "General Relativity", "Quantum Mechanics", "Black Holes", "Big Bang"],
    categories: ["Physics", "Astronomy"],
    accessLocations: [
      {
        source: "Library Reference",
        url: "https://archive.org/details/abriefhistoryoft00hawk",
        type: "INTERNET_ARCHIVE",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "Attention Is All You Need",
    description: "The seminal paper that introduced the Transformer architecture, which powers modern large language models.",
    abstract: "We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely. Experiments on two machine translation tasks show these models to be superior in quality while being more parallelizable and requiring significantly less time to train.",
    type: "PAPER",
    publicationDate: new Date("2017-06-12"),
    language: "en",
    journal: "Advances in Neural Information Processing Systems",
    doi: "10.48550/arXiv.1706.03762",
    arxivId: "1706.03762",
    openAccess: true,
    oaStatus: "green",
    citationCount: 112450,
    coverUrl: "https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&q=80&w=300",
    authors: [
      { name: "Ashish Vaswani" },
      { name: "Noam Shazeer" },
      { name: "Niki Parmar" },
      { name: "Jakob Uszkoreit" },
      { name: "Llion Jones" },
      { name: "Aidan N. Gomez" },
      { name: "Lukasz Kaiser" },
      { name: "Illia Polosukhin" }
    ],
    topics: ["Deep Learning", "Transformers", "Natural Language Processing", "Machine Learning", "Attention Mechanisms"],
    categories: ["Computer Science", "AI"],
    accessLocations: [
      {
        source: "arXiv preprint",
        url: "https://arxiv.org/abs/1706.03762",
        pdfUrl: "https://arxiv.org/pdf/1706.03762.pdf",
        type: "ARXIV",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "Computing Machinery and Intelligence",
    description: "The pioneering paper by Alan Turing that proposed the Turing Test and laid the philosophical foundations of AI.",
    abstract: "I propose to consider the question, 'Can machines think?' This should begin with definitions of the meaning of the terms 'machine' and 'think'. The question is answered through the 'Imitation Game', now widely known as the Turing Test.",
    type: "PAPER",
    publicationDate: new Date("1950-10-01"),
    language: "en",
    journal: "Mind",
    doi: "10.1093/mind/LIX.236.433",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 18230,
    coverUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Alan Turing",
        bio: "Alan Mathison Turing was an English mathematician, computer scientist, logician, cryptanalyst, philosopher, and theoretical biologist. He was highly influential in the development of theoretical computer science.",
      }
    ],
    topics: ["Artificial Intelligence", "Philosophy of Mind", "Turing Test", "Cognitive Science"],
    categories: ["Computer Science", "Philosophy", "AI"],
    accessLocations: [
      {
        source: "Oxford Mind Journal",
        url: "https://academic.oup.com/mind/article/LIX/236/433/986233",
        pdfUrl: "https://www.cs.umbc.edu/courses/331/papers/turing.pdf",
        type: "PUBLISHER",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "A Mathematical Theory of Communication",
    description: "Claude Shannon's revolutionary paper that founded the field of Information Theory.",
    abstract: "The recent development of various methods of modulation... has broadened the interest in a general theory of communication. In this paper we extend the theory to include a number of new factors, in particular the effect of noise in the channel, and savings due to statistical structure of the message.",
    type: "PAPER",
    publicationDate: new Date("1948-07-01"),
    language: "en",
    journal: "Bell System Technical Journal",
    doi: "10.1002/j.1538-7305.1948.tb01338.x",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 65400,
    coverUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Claude E. Shannon",
        bio: "Claude Elwood Shannon was an American mathematician, electrical engineer, and cryptographer known as the 'father of information theory'.",
      }
    ],
    topics: ["Information Theory", "Cryptography", "Entropy", "Signals", "Telecommunications"],
    categories: ["Computer Science", "Mathematics"],
    accessLocations: [
      {
        source: "Bell Labs",
        url: "https://ieeexplore.ieee.org/document/6773024",
        pdfUrl: "https://math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf",
        type: "PUBLISHER",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "The Unreasonable Effectiveness of Mathematics in the Natural Sciences",
    description: "A philosophical classic examining why mathematical structures describe physics so well.",
    abstract: "The article examines the role of mathematics in physics, arguing that the mathematical formulation of the laws of nature is a wonderful gift which we neither understand nor deserve. We should be grateful for it and hope that it will remain valid in future research.",
    type: "PAPER",
    publicationDate: new Date("1960-02-01"),
    language: "en",
    journal: "Communications on Pure and Applied Mathematics",
    doi: "10.1002/cpa.3160130102",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 8430,
    coverUrl: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Eugene Wigner",
        bio: "Eugene Paul 'E. P.' Wigner was a Hungarian-American theoretical physicist, engineer and mathematician who received the Nobel Prize in Physics in 1963.",
      }
    ],
    topics: ["Philosophy of Mathematics", "Philosophy of Science", "Theoretical Physics", "Mathematical Physics"],
    categories: ["Physics", "Mathematics", "Philosophy"],
    accessLocations: [
      {
        source: "Read Free (Dartmouth)",
        url: "https://www.maths.ed.ac.uk/~v1tshort/propaganda/wigner.pdf",
        pdfUrl: "https://www.maths.ed.ac.uk/~v1tshort/propaganda/wigner.pdf",
        type: "OTHER",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "On the Origin of Species",
    subtitle: "By Means of Natural Selection",
    description: "Charles Darwin's groundbreaking work introducing the theory of evolution by natural selection.",
    abstract: "Darwin's book introduced the scientific theory that populations evolve over the course of generations through a process of natural selection. It presented a body of evidence that the diversity of life arose by common descent through a branching pattern of evolution.",
    type: "BOOK",
    publicationDate: new Date("1859-11-24"),
    language: "en",
    publisher: "John Murray",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 154200,
    coverUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Charles Darwin",
        bio: "Charles Robert Darwin was an English naturalist, geologist and biologist, best known for his contributions to evolutionary biology.",
      }
    ],
    topics: ["Evolutionary Biology", "Natural Selection", "Genetics", "Zoology", "Natural History"],
    categories: ["Biology"],
    accessLocations: [
      {
        source: "Project Gutenberg (Online)",
        url: "https://www.gutenberg.org/ebooks/1228",
        type: "PROJECT_GUTENBERG",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "The Wealth of Nations",
    subtitle: "An Inquiry into the Nature and Causes of the Wealth of Nations",
    description: "The foundational text of classical economics by Adam Smith.",
    abstract: "Smith's work is one of the world's first collected descriptions of what builds nations' wealth. The book touches upon broad topics like the division of labor, productivity, and free markets, establishing the concept of the 'invisible hand'.",
    type: "BOOK",
    publicationDate: new Date("1776-03-09"),
    language: "en",
    publisher: "W. Strahan and T. Cadell",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 78940,
    coverUrl: "https://images.unsplash.com/photo-1621252179027-94459d278660?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Adam Smith",
        bio: "Adam Smith was a Scottish philosopher who is considered the father of modern economics and a pioneer of political economy.",
      }
    ],
    topics: ["Classical Economics", "Free Markets", "Capitalism", "Division of Labor", "Political Economy"],
    categories: ["Economics", "Philosophy"],
    accessLocations: [
      {
        source: "Project Gutenberg (Read Free)",
        url: "https://www.gutenberg.org/ebooks/3300",
        type: "PROJECT_GUTENBERG",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "Critique of Pure Reason",
    description: "Immanuel Kant's philosophical masterpiece establishing transcendental idealism.",
    abstract: "Kant investigates the limits and scope of human metaphysics and reason. He proposes a synthesis of rationalism and empiricism, arguing that while all our knowledge begins with experience, it does not all arise out of experience.",
    type: "BOOK",
    publicationDate: new Date("1781-05-01"),
    language: "en",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 61240,
    coverUrl: "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Immanuel Kant",
        bio: "Immanuel Kant was a German philosopher and one of the central Enlightenment thinkers. Kant's comprehensive and systematic works in epistemology, metaphysics, ethics, and aesthetics have made him one of the most influential figures in modern Western philosophy.",
      }
    ],
    topics: ["Metaphysics", "Epistemology", "Rationalism", "Empiricism", "Transcendental Idealism"],
    categories: ["Philosophy"],
    accessLocations: [
      {
        source: "Project Gutenberg (Read Online)",
        url: "https://www.gutenberg.org/ebooks/4280",
        type: "PROJECT_GUTENBERG",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "The Interpretation of Dreams",
    description: "Sigmund Freud's landmark text introducing psychoanalysis.",
    abstract: "Freud introduces his theory of the unconscious mind in relation to dream interpretation, arguing that dreams are forms of 'wish fulfillment' — attempts by the unconscious to resolve a conflict of some sort.",
    type: "BOOK",
    publicationDate: new Date("1899-11-04"),
    language: "de",
    publisher: "Franz Deuticke",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 42100,
    coverUrl: "https://images.unsplash.com/photo-1518331647614-7a1f04db3437?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Sigmund Freud",
        bio: "Sigmund Freud was an Austrian neurologist and the founder of psychoanalysis, a clinical method for treating psychopathology through dialogue between a patient and a psychoanalyst.",
      }
    ],
    topics: ["Psychoanalysis", "Unconscious Mind", "Dream Interpretation", "Psychotherapy"],
    categories: ["Psychology", "Medicine"],
    accessLocations: [
      {
        source: "Project Gutenberg (Free Translation)",
        url: "https://www.gutenberg.org/ebooks/60721",
        type: "PROJECT_GUTENBERG",
        isOpenAccess: true,
      }
    ]
  },
  {
    title: "Alice's Adventures in Wonderland",
    description: "Lewis Carroll's masterpiece of literary nonsense.",
    abstract: "Alice falls down a rabbit hole into a fantasy world populated by peculiar, anthropomorphic creatures. The tale plays with logic, giving the story lasting popularity with adults as well as with children.",
    type: "LITERATURE",
    publicationDate: new Date("1865-11-26"),
    language: "en",
    publisher: "Macmillan",
    openAccess: true,
    oaStatus: "gold",
    citationCount: 34000,
    coverUrl: "https://images.unsplash.com/photo-1592496431122-2349e0fbc666?auto=format&fit=crop&q=80&w=300",
    authors: [
      {
        name: "Lewis Carroll",
        bio: "Charles Lutwidge Dodgson, better known by his pen name Lewis Carroll, was an English writer of children's fiction, mathematician, photographer, inventor and Anglican deacon.",
      }
    ],
    topics: ["Literary Nonsense", "Fantasy Literature", "Logic", "Classic Fiction"],
    categories: ["Literature"],
    accessLocations: [
      {
        source: "Project Gutenberg (Read Free)",
        url: "https://www.gutenberg.org/ebooks/11",
        type: "PROJECT_GUTENBERG",
        isOpenAccess: true,
      }
    ]
  }
];

async function main() {
  console.log("Seeding started...");

  for (const item of worksToSeed) {
    // Check if work exists
    let existingWork = await db.work.findFirst({
      where: { title: item.title },
    });

    if (existingWork) {
      console.log(`Work "${item.title}" already exists. Skipping.`);
      continue;
    }

    // Connect or create authors
    const authorIds = [];
    for (const author of item.authors) {
      let dbAuthor = await db.author.findFirst({
        where: { name: author.name },
      });

      if (!dbAuthor) {
        dbAuthor = await db.author.create({
          data: {
            name: author.name,
            bio: (author as any).bio || null,
          },
        });
      }
      authorIds.push(dbAuthor.id);
    }

    // Connect or create topics
    const topicConnect = [];
    for (const topic of item.topics) {
      const dbTopic = await db.topic.upsert({
        where: { name: topic },
        update: {},
        create: { name: topic },
      });
      topicConnect.push({ id: dbTopic.id });
    }

    // Connect or create categories
    const categoryConnect = [];
    for (const cat of item.categories) {
      const dbCat = await db.category.upsert({
        where: { name: cat },
        update: {},
        create: { name: cat },
      });
      categoryConnect.push({ id: dbCat.id });
    }

    // Create the work
    const created = await db.work.create({
      data: {
        title: item.title,
        subtitle: item.subtitle,
        description: item.description,
        abstract: item.abstract,
        type: item.type,
        publicationDate: item.publicationDate,
        language: item.language,
        publisher: item.publisher,
        journal: item.journal,
        doi: item.doi,
        isbn: item.isbn,
        arxivId: item.arxivId,
        openAccess: item.openAccess,
        oaStatus: item.oaStatus,
        coverUrl: item.coverUrl,
        citationCount: item.citationCount,
        authors: {
          connect: authorIds.map((id) => ({ id })),
        },
        topics: {
          connect: topicConnect,
        },
        categories: {
          connect: categoryConnect,
        },
        accessLocations: {
          create: item.accessLocations,
        },
        sourceRecords: {
          create: {
            source: "SEED",
            externalId: item.title.replace(/\s+/g, "_").toLowerCase(),
            rawMetadata: JSON.stringify(item),
          },
        },
      },
    });

    console.log(`Created: ${created.title}`);
  }

  // Create a default demo user for testing Phase 6
  const defaultUser = await db.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      email: "demo@example.com",
      username: "demouser",
      name: "Demo Reader",
      password: "password123", // in production, hash it, but this is a local seed
    },
  });

  console.log(`Default Demo User Upserted: ${defaultUser.username}`);

  // Create related works citations link for Turing paper citing Shannon theory
  const turingWork = await db.work.findFirst({ where: { title: "Computing Machinery and Intelligence" } });
  const shannonWork = await db.work.findFirst({ where: { title: "A Mathematical Theory of Communication" } });
  if (turingWork && shannonWork) {
    await db.work.update({
      where: { id: turingWork.id },
      data: {
        references: {
          connect: { id: shannonWork.id }
        }
      }
    });
    console.log("Linked Turing paper citing Shannon's Information Theory!");
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
