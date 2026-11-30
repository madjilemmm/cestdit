import {
  BadgeCheck,
  BookUser,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  Columns3,
  FileText,
  FilePenLine,
  FolderDown,
  Handshake,
  LayoutDashboard,
  Lightbulb,
  MessageCircleQuestion,
  Mic,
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
  groupe: "" | "Produire" | "Suivre" | "Parole" | "Marque";
  /** Pages qui allument aussi cet élément (ex. le pipeline allume « Sujets »). */
  aussi?: string[];
  /** Pas affiché dans la barre latérale (accessible autrement). */
  masque?: boolean;
};

export const GROUPES = ["", "Produire", "Suivre", "Parole", "Marque"] as const;

export const MODULES: Module[] = [
  { slug: "", groupe: "", href: "/", nom: "Tableau de bord", aQuoiCaSert: "Ce qui est chaud aujourd'hui, ce qui part cette semaine, ce qui bloque.", icone: LayoutDashboard },
  { slug: "flux", groupe: "", href: "/flux", nom: "Actus du jour", aQuoiCaSert: "Les dépêches politiques du jour, triées par pertinence.", icone: Rss },
  { slug: "sujets", groupe: "Produire", aussi: ["/pipeline"], href: "/sujets", nom: "Sujets", aQuoiCaSert: "Toutes tes idées, avec leur angle et leur format.", icone: Lightbulb },
  { slug: "pipeline", groupe: "Produire", masque: true, href: "/pipeline", nom: "Pipeline", aQuoiCaSert: "Où en est chaque contenu, de l'idée à la publication.", icone: Columns3 },
  { slug: "calendrier", groupe: "Produire", href: "/calendrier", nom: "Calendrier", aQuoiCaSert: "Qui publie quoi, où et quand.", icone: CalendarDays },
  { slug: "scripts", groupe: "Produire", href: "/scripts", nom: "Scripts", aQuoiCaSert: "Écris en trois temps : Ils l'ont dit, On t'explique, C'est dit.", icone: FileText },
  { slug: "sources", groupe: "Produire", href: "/sources", nom: "Sources & vérification", aQuoiCaSert: "Chaque contenu a ses sources et sa vérification.", icone: BadgeCheck },
  { slug: "pluralisme", groupe: "Suivre", href: "/pluralisme", nom: "Pluralisme", aQuoiCaSert: "Qui on cite, et si l'équilibre tient.", icone: Scale },
  { slug: "corrections", groupe: "Suivre", href: "/corrections", nom: "Corrections", aQuoiCaSert: "Les erreurs reconnues et ce qu'on a corrigé.", icone: FilePenLine },
  { slug: "agenda", groupe: "Suivre", href: "/agenda", nom: "Agenda politique", aQuoiCaSert: "Votes, débats, élections : les dates à ne pas rater.", icone: CalendarClock },
  { slug: "promesses", groupe: "Suivre", href: "/promesses", nom: "Promesses", aQuoiCaSert: "Ce qui a été promis, et ce qui a été tenu.", icone: Handshake },
  { slug: "voix-des-jeunes", groupe: "Parole", href: "/voix-des-jeunes", nom: "Voix des jeunes", aQuoiCaSert: "Les témoignages et micros-trottoirs, avec autorisation.", icone: Mic },
  { slug: "audience", groupe: "Parole", href: "/audience", nom: "Questions du public", aQuoiCaSert: "Ce que ton public demande en commentaires et en DM.", icone: MessageCircleQuestion },
  { slug: "stats", groupe: "Suivre", href: "/stats", nom: "Stats", aQuoiCaSert: "Vues, abonnés, engagement : ta saisie de la semaine.", icone: ChartColumn },
  { slug: "contacts", groupe: "Parole", href: "/contacts", nom: "Contacts", aQuoiCaSert: "Élus, experts, journalistes, partenaires.", icone: BookUser },
  { slug: "ressources", groupe: "Marque", href: "/ressources", nom: "Logos & charte", aQuoiCaSert: "La charte, les logos et les stickers à télécharger.", icone: FolderDown },
  { slug: "parametres", groupe: "Marque", href: "/parametres", nom: "Paramètres", aQuoiCaSert: "Règle le score du flux et les seuils d'alerte.", icone: Settings, adminSeulement: true },
  { slug: "equipe", groupe: "Marque", href: "/equipe", nom: "Équipe", aQuoiCaSert: "Invite, retire, donne les rôles.", icone: Users, adminSeulement: true },
];
