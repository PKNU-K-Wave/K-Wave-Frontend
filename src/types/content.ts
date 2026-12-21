export type Language = 'en' | 'zh' | 'ja';

export type ContentKind = 'movie' | 'drama' | 'song' | 'idol' | 'food';

export type VideoFoodLink = { foodId: number; contentId: number; name: string; nameKo?: string | null; imageUrl?: string | null; scene?: string | null; sceneLanguage?: string | null };
export type FilmingLocation = { name: string; nameKo: string; region?: string | null; scene?: string | null; sceneLanguage?: string | null; imageUrl?: string | null; mapUrl: string };
export type FoodVideoLink = { contentId: number; type: string; title: string; year?: number | null; posterThumbUrl?: string | null; scene?: string | null; sceneLanguage?: string | null };

export type BaseContent = {
  id: string;
  contentId?: number;
  relatedContentIds?: number[];
  kind: ContentKind;
  title: string;
  subtitle: string;
  imageUrl: string;
  thumbnailUrl?: string;
  tags: string[];
  genres?: string[];
  description: string;
};

// 넷플릭스·디즈니+ 작품 페이지로 바로 가는 주소
export type OttLink = { provider: 'netflix' | 'disney'; url: string };
export type VideoTrailer = { youtubeKey: string; kind: 'Trailer' | 'Teaser'; name?: string };

export type VideoContent = BaseContent & {
  kind: 'movie' | 'drama';
  year: number;
  director: string;
  originalDirector?: string;
  foods?: VideoFoodLink[];
  filmingLocations?: FilmingLocation[];
  cast: Person[];
  ostIds: string[];
  streaming: string[];
  ottLinks?: OttLink[];
  trailer?: VideoTrailer;
  famousLines?: string[];
  connectedItems?: KWaveContent[];
  voteAverage?: number;
  voteCount?: number;
  resolvedLanguage?: string;
  culturalBackground?: string;
  summary?: string;
  seasonCount?: number;
  totalEpisodes?: number;
  seasons?: Array<{ number: number; name?: string | null; episodes?: number | null; airDate?: string | null }>;
  ostCount?: number;
  relatedCount?: number;
  relationType?: string;
  sharedActors?: Array<{ actorId: number; name: string; originalName?: string | null }>;
};

export type SongContent = BaseContent & {
  kind: 'song';
  artist: string;
  album: string;
  releaseYear: number;
  relatedIdolIds: string[];
  previewUrl?: string;
  itunesTrackId?: string;
  trackSeconds?: number;
  recordType?: string;
  isTitleTrack?: boolean;
  featuring?: string;
  mood?: string;
  connectedItems?: KWaveContent[];
  challengeUrl?: string;
};

export type IdolContent = BaseContent & {
  kind: 'idol';
  isGroup?: boolean;
  instagramUrl: string;
  challengeUrl?: string;
  members: Person[];
  relatedSongIds: string[];
  connectedItems?: KWaveContent[];
  debutYear?: number;
  generation?: string;
  generationName?: string;
  agency?: string;
  fandomName?: string;
  fandomCulture?: string;
  trackTotal?: number;
};

export type FoodContent = BaseContent & {
  kind: 'food';
  cookTime?: string;
  difficulty?: 'Easy' | 'Medium';
  ingredients: string[];
  steps: string[];
  foodInfo?: FoodInfo;
  recipeId?: number;
  recipe?: RecipeDetail;
};

export type Nutrition = { servingSizeG?: number | null; caloriesKcal?: number | null; carbohydrateG?: number | null; proteinG?: number | null; fatG?: number | null; sodiumMg?: number | null };
export type RecipeSummary = { recipeId: number; name: string; resolvedLanguage?: string; foodId?: number | null; dishType?: string | null; dishTypeName?: string | null; cookingMethod?: string | null; cookingMethodName?: string | null; caloriesKcal?: number | null; imageUrl?: string | null };
export type RecipeDetail = RecipeSummary & Nutrition & { ingredients?: string | null; tip?: string | null; steps: Array<{ order: number; description: string; imageUrl?: string | null }> };
export type FoodInfo = Nutrition & { resolvedLanguage?: string; nameKo?: string; nameRomanized?: string; categoryCode?: string; categoryName?: string; spiceLevel?: number | null; isVegetarian?: boolean | null; containsPork?: boolean | null; containsBeef?: boolean | null; containsSeafood?: boolean | null; taste?: string | null; howToEat?: string | null; imageAuthor?: string | null; imageLicense?: string | null; imageSourceUrl?: string | null; videos?: FoodVideoLink[]; recipes?: RecipeSummary[] };

export type Person = {
  actorId?: number;
  soloArtistId?: number;
  name: string;
  originalName?: string;
  role: string;
  originalCharacterName?: string;
  imageUrl: string;
};

export type KWaveContent = VideoContent | SongContent | IdolContent | FoodContent;
