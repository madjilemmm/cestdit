import {
  BadgeCheck,
  BookUser,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  Columns3,
  FileText,
  FolderDown,
  LayoutDashboard,
  Library,
  Lightbulb,
  MessageSquareQuote,
  Sparkles,
  TrendingUp,
  Rss,
  Scale,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type Module = {
  slug: string;
  href: string;
  nom: string;
  /** Une phrase, au tutoiement, pour dire à quoi ça sert. */
  aQuoiCaSert: string;
  icone: LucideIcon;
  adminSeulement?: boolean;
  /** Rubrique de la barre latérale. */
  groupe: "" | "Veille" | "Produire" | "Suivre" | "Parole" | "Marque";
  /** Pages qui allument aussi cet élément (ex. le pipeline allume « Sujets »). */
  aussi?: string[];
  /** Pas affiché dans la barre latérale (accessible autrement). */
  masque?: boolean;
};

export const GROUPES = ["", "Veille", "Produire", "Suivre", "Parole", "Marque"] as const;

export const MODULES: Module[] = [
  { slug: "", groupe: "", href: "/", nom: "Tableau de bord", aQuoiCaSert: "Ce qui est chaud aujourd'hui, ce qui part cette semaine, ce qui bloque.", icone: LayoutDashboard },
  { slug: "idees", groupe: "", href: "/idees", nom: "Idées du jour", aQuoiCaSert: "Chaque matin, des idées de sujets d'après les tendances.", icone: Sparkles },
  { slug: "flux", groupe: "", href: "/flux", nom: "Actus du jour", aQuoiCaSert: "Les dépêches politiques du jour, triées par pertinence.", icone: Rss },
  { slug: "veille", groupe: "Veille", href: "/veille", nom: "Réseaux sociaux", aQuoiCaSert: "Ce qui est tendance en ce moment.", icone: TrendingUp },
  { slug: "bibliotheque", groupe: "Veille", href: "/bibliotheque", nom: "Bibliothèque", aQuoiCaSert: "Les articles fiables à lire, croisés.", icone: Library },
  { slug: "agenda", groupe: "Veille", href: "/agenda", nom: "Agenda politique", aQuoiCaSert: "Les dates à ne pas rater.", icone: CalendarClock },
  { slug: "sujets", groupe: "Produire", aussi: ["/pipeline"], href: "/sujets", nom: "Sujets", aQuoiCaSert: "Toutes tes idées, avec leur angle et leur format.", icone: Lightbulb },
  { slug: "pipeline", groupe: "Produire", masque: true, href: "/pipeline", nom: "Pipeline", aQuoiCaSert: "Où en est chaque contenu, de l'idée à la publication.", icone: Columns3 },
  { slug: "calendrier", groupe: "Produire", href: "/calendrier", nom: "Calendrier", aQuoiCaSert: "Qui publie quoi, où et quand.", icone: CalendarDays },
  { slug: "scripts", groupe: "Produire", href: "/scripts", nom: "Scripts", aQuoiCaSert: "Écris en trois temps : Ils l'ont dit, On t'explique, C'est dit.", icone: FileText },
  { slug: "sources", groupe: "Produire", href: "/sources", nom: "Sources & vérification", aQuoiCaSert: "Chaque contenu a ses sources et sa vérification.", icone: BadgeCheck },
  { slug: "pluralisme", groupe: "Suivre", href: "/pluralisme", nom: "Pluralisme", aQuoiCaSert: "Qui on cite, et si l'équilibre tient.", icone: Scale },
  { slug: "stats", groupe: "Suivre", href: "/stats", nom: "Stats", aQuoiCaSert: "Vues, abonnés, engagement : ta saisie de la semaine.", icone: ChartColumn },
  { slug: "faq", groupe: "Parole", href: "/faq", nom: "FAQ & langage", aQuoiCaSert: "Les éléments de langage de toute l'équipe.", icone: MessageSquareQuote },
  { slug: "contacts", groupe: "Parole", href: "/contacts", nom: "Contacts", aQuoiCaSert: "Élus, experts, journalistes, partenaires.", icone: BookUser },
  { slug: "ressources", groupe: "Marque", href: "/ressources", nom: "Logos & charte", aQuoiCaSert: "La charte, les logos et les stickers à télécharger.", icone: FolderDown },
  { slug: "parametres", groupe: "Marque", href: "/parametres", nom: "Paramètres", aQuoiCaSert: "Règle le score du flux et les seuils d'alerte.", icone: Settings, adminSeulement: true },
  { slug: "equipe", groupe: "Marque", href: "/equipe", nom: "Équipe", aQuoiCaSert: "Invite, retire, donne les rôles.", icone: Users, adminSeulement: true },
];
