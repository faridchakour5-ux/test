import { ArefRuqaa_700Bold } from '@expo-google-fonts/aref-ruqaa/700Bold';
import { DancingScript_600SemiBold } from '@expo-google-fonts/dancing-script/600SemiBold';

// Écriture « à la main », élégante, pour les grands titres seulement (le texte courant, les prix et les formulaires restent
// dans une police très lisible). Latin: Dancing Script. Arabe: Aref Ruqaa (le style ruqʿa, l'écriture manuscrite arabe).
// Polices libres (licence SIL OFL), incluses dans l'application: aucun téléchargement.
export const SCRIPT_LATIN = 'ZitounScript';
export const SCRIPT_ARABIC = 'ZitounScriptArabic';
export const SCRIPT_FONT_FILES = { [SCRIPT_LATIN]: DancingScript_600SemiBold, [SCRIPT_ARABIC]: ArefRuqaa_700Bold };
