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
};

export const MODULES: Module[] = [
  { slug: "", href: "/", nom: "Tableau de bord", aQuoiCaSert: "Ce qui est chaud aujourd'hui, ce qui part cette semaine, ce qui bloque.", icone: LayoutDashboard },
  { slug: "flux", href: "/flux", nom: "Flux d'actualité", aQuoiCaSert: "Les dépêches politiques du jour, triées par pertinence.", icone: Rss },
  { slug: "sujets", href: "/sujets", nom: "Banque de sujets", aQuoiCaSert: "Toutes tes idées, avec leur angle et leur format.", icone: Lightbulb },
  { slug: "pipeline", href: "/pipeline", nom: "Pipeline", aQuoiCaSert: "Où en est chaque contenu, de l'idée à la publication.", icone: Columns3 },
  { slug: "calendrier", href: "/calendrier", nom: "Calendrier éditorial", aQuoiCaSert: "Qui publie quoi, où et quand.", icone: CalendarDays },
  { slug: "scripts", href: "/scripts", nom: "Scripts", aQuoiCaSert: "Écris en trois temps : Ils l'ont dit, On t'explique, C'est dit.", icone: FileText },
  { slug: "sources", href: "/sources", nom: "Sources & fact-checking", aQuoiCaSert: "Chaque contenu a ses sources et sa vérification.", icone: BadgeCheck },
  { slug: "pluralisme", href: "/pluralisme", nom: "Baromètre de pluralisme", aQuoiCaSert: "Qui on cite, et si l'équilibre tient.", icone: Scale },
  { slug: "corrections", href: "/corrections", nom: "Registre des corrections", aQuoiCaSert: "Les erreurs reconnues et ce qu'on a corrigé.", icone: FilePenLine },
  { slug: "agenda", href: "/agenda", nom: "Agenda politique", aQuoiCaSert: "Votes, débats, élections : les dates à ne pas rater.", icone: CalendarClock },
  { slug: "promesses", href: "/promesses", nom: "Tracker de promesses", aQuoiCaSert: "Ce qui a été promis, et ce qui a été tenu.", icone: Handshake },
  { slug: "voix-des-jeunes", href: "/voix-des-jeunes", nom: "Voix des jeunes", aQuoiCaSert: "Les témoignages et micros-trottoirs, avec autorisation.", icone: Mic },
  { slug: "audience", href: "/audience", nom: "Questions de l'audience", aQuoiCaSert: "Ce que ton public demande en commentaires et en DM.", icone: MessageCircleQuestion },
  { slug: "stats", href: "/stats", nom: "Stats", aQuoiCaSert: "Vues, abonnés, engagement : ta saisie de la semaine.", icone: ChartColumn },
  { slug: "contacts", href: "/contacts", nom: "Contacts", aQuoiCaSert: "Élus, experts, journalistes, partenaires.", icone: BookUser },
  { slug: "ressources", href: "/ressources", nom: "Ressources de marque", aQuoiCaSert: "La charte, les logos et les stickers à télécharger.", icone: FolderDown },
  { slug: "parametres", href: "/parametres", nom: "Paramètres", aQuoiCaSert: "Règle le score du flux et les seuils d'alerte.", icone: Settings, adminSeulement: true },
  { slug: "equipe", href: "/equipe", nom: "Équipe", aQuoiCaSert: "Invite, retire, donne les rôles.", icone: Users, adminSeulement: true },
];
