/**
 * Supabase データベースの型定義。
 * supabase/migrations/ 以下のマイグレーションと一致させること。
 * Supabase CLI を導入したら `supabase gen types typescript` の出力で置き換えてよい。
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ContentStatus = "draft" | "published";
export type Level = 1 | 2 | 3 | 4 | 5;
export type QuizDifficulty = "beginner" | "intermediate" | "advanced";
export type QuizQuestionType = "multiple_choice" | "true_false";
export type QuizMode = "category" | "difficulty" | "random" | "retry";
export type Prefecture = "愛知県" | "岐阜県" | "三重県" | "静岡県";
export type Brewer =
  | "hario_v60"
  | "kalita_wave"
  | "origami"
  | "chemex"
  | "french_press"
  | "aeropress"
  | "clever"
  | "espresso"
  | "siphon"
  | "other";
export type RoastLevel =
  | "light"
  | "cinnamon"
  | "medium"
  | "high"
  | "city"
  | "full_city"
  | "french"
  | "italian";
export type ProfileRole = "user" | "admin";
export type LessonStatus = "in_progress" | "completed";

type Timestamps = { created_at: string; updated_at: string };

type Relationship<
  Name extends string,
  Column extends string,
  Ref extends string,
  RefColumn extends string = "id",
> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: [RefColumn];
};

/**
 * Row から Insert / Update を導く。
 * Required: 挿入時に必須の列 / Generated: DB が計算する列(書き込み不可)
 */
type Table<
  Row extends Record<string, unknown>,
  Required extends keyof Row,
  Generated extends keyof Row = never,
  Relationships extends Relationship<string, string, string, string>[] = [],
> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required | Generated>>;
  Update: Partial<Omit<Row, Generated>>;
  Relationships: Relationships;
};

export type ProfileRow = Timestamps & {
  id: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
  role: ProfileRole;
};

export type CoffeeCategoryRow = Timestamps & {
  id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
};

export type CoffeeArticleRow = Timestamps & {
  id: string;
  category_id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  level: Level;
  reading_minutes: number;
  tags: string[];
  cover_image_url: string | null;
  cover_image_alt: string | null;
  sources: string[];
  status: ContentStatus;
  published_at: string | null;
  search_text: string;
};

export type CoffeeArticleRelationRow = {
  article_id: string;
  related_article_id: string;
  sort_order: number;
  created_at: string;
};

export type CoffeeCourseRow = Timestamps & {
  id: string;
  slug: string;
  title: string;
  description: string;
  theme: string;
  level: Level;
  recommended_order: number;
  cover_image_url: string | null;
  status: ContentStatus;
};

export type CoffeeLessonRow = Timestamps & {
  id: string;
  course_id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  sort_order: number;
  estimated_minutes: number;
  article_id: string | null;
  status: ContentStatus;
};

export type UserLessonProgressRow = Timestamps & {
  user_id: string;
  lesson_id: string;
  status: LessonStatus;
  started_at: string;
  completed_at: string | null;
  last_viewed_at: string;
};

export type UserArticleMarkRow = {
  user_id: string;
  article_id: string;
  created_at: string;
};

export type QuizCategoryRow = Timestamps & {
  id: string;
  slug: string;
  name: string;
  sort_order: number;
};

export type QuizQuestionRow = Timestamps & {
  id: string;
  /** 初期データの識別子(20261222000000_quiz_question_slug.sql)。null 可 */
  slug: string | null;
  category_id: string;
  difficulty: QuizDifficulty;
  question_type: QuizQuestionType;
  question: string;
  explanation: string;
  related_article_id: string | null;
  status: ContentStatus;
};

/** is_correct は anon / authenticated から SELECT できない(answer_quiz_question で判定) */
export type QuizOptionRow = Timestamps & {
  id: string;
  question_id: string;
  label: string;
  is_correct: boolean;
  sort_order: number;
};

export type QuizAttemptRow = Timestamps & {
  id: string;
  user_id: string;
  mode: QuizMode;
  category_id: string | null;
  difficulty: QuizDifficulty | null;
  total_questions: number;
  started_at: string;
  completed_at: string | null;
};

export type QuizAnswerRow = {
  id: string;
  attempt_id: string;
  user_id: string;
  question_id: string;
  selected_option_id: string | null;
  is_correct: boolean;
  answered_at: string;
  created_at: string;
};

export type CafeRow = Timestamps & {
  id: string;
  slug: string;
  name: string;
  prefecture: Prefecture;
  city: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  shop_types: string[];
  description: string;
  features: string[];
  business_hours: string | null;
  regular_holiday: string | null;
  website_url: string | null;
  instagram_url: string | null;
  google_place_id: string | null;
  source_name: string;
  source_url: string | null;
  source_checked_on: string | null;
  is_sample: boolean;
  status: ContentStatus;
  /** 運営者が店名・住所を確かめたら true。OpenStreetMap の登録だけをもとにしたお店は false */
  verified: boolean;
  /** OpenStreetMap の要素(node/123 など) */
  osm_ref: string | null;
  /** 焙煎度(light / medium / medium_dark / dark)。取得元に書かれているものだけ */
  roast_levels: string[];
  /** 扱う豆の産地(国名。確認した時点のもの) */
  origins: string[];
  /** 淹れ方(hand_drip / espresso / siphon など) */
  brew_methods: string[];
  /** サービス(beans / online_shop / takeout / eat_in など) */
  services: string[];
};

export type CafeCandidateKind = "cafe" | "coffee_shop";
export type CafeCandidateStatus = "new" | "drafted" | "dismissed";

/** OpenStreetMap から集めたお店の候補(管理者のみ) */
export type CafeCandidateRow = Timestamps & {
  id: string;
  osm_type: "node" | "way" | "relation";
  osm_id: number;
  name: string;
  prefecture: Prefecture;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  kind: CafeCandidateKind;
  website_url: string | null;
  instagram_url: string | null;
  /** OpenStreetMap のタグ(キーも値も文字列) */
  tags: Record<string, string>;
  status: CafeCandidateStatus;
  cafe_id: string | null;
  fetched_at: string;
};

export type UserFavoriteCafeRow = {
  user_id: string;
  cafe_id: string;
  created_at: string;
};

export type TastingNoteRow = Timestamps & {
  id: string;
  user_id: string;
  coffee_name: string;
  country: string | null;
  region: string | null;
  farm: string | null;
  variety: string | null;
  process: string | null;
  roast_level: RoastLevel | null;
  shop_name: string | null;
  cafe_id: string | null;
  tasted_on: string;
  photo_path: string | null;
  aroma_score: number | null;
  acidity_score: number | null;
  bitterness_score: number | null;
  sweetness_score: number | null;
  body_score: number | null;
  aftertaste_score: number | null;
  overall_score: number | null;
  memo: string;
  search_text: string;
};

export type GreenBeanRow = Timestamps & {
  id: string;
  user_id: string;
  name: string;
  country: string | null;
  region: string | null;
  farm: string | null;
  variety: string | null;
  process: string | null;
  supplier: string | null;
  memo: string;
};

export type BrewingRecipeRow = Timestamps & {
  id: string;
  user_id: string;
  name: string;
  bean_name: string | null;
  brewer: Brewer;
  dose_g: number;
  water_g: number;
  water_temp_c: number | null;
  grind_size: string | null;
  bloom_seconds: number | null;
  total_time_seconds: number | null;
  brew_method: string;
  flavor_notes: string;
  comment: string;
  photo_path: string | null;
  is_favorite: boolean;
  source_recipe_id: string | null;
  brew_ratio: number;
};

export type BrewingRecipePourRow = Timestamps & {
  id: string;
  recipe_id: string;
  pour_index: number;
  water_g: number;
  start_seconds: number | null;
};

export type RoastingRecordRow = Timestamps & {
  id: string;
  user_id: string;
  green_bean_id: string | null;
  bean_name: string;
  country: string | null;
  region: string | null;
  variety: string | null;
  process: string | null;
  green_supplier: string | null;
  roasted_on: string;
  roaster_machine: string | null;
  green_weight_g: number;
  roasted_weight_g: number;
  duration_seconds: number | null;
  charge_temp_c: number | null;
  drop_temp_c: number | null;
  first_crack_seconds: number | null;
  second_crack_seconds: number | null;
  roast_level: RoastLevel | null;
  notes: string;
  rating: number | null;
  photo_path: string | null;
  weight_loss_pct: number;
};

export type RoastingCurvePointRow = {
  id: string;
  record_id: string;
  elapsed_seconds: number;
  bean_temp_c: number | null;
  env_temp_c: number | null;
  event: string | null;
  created_at: string;
};

type Meta = "created_at" | "updated_at";

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, "id", Meta>;
      coffee_categories: Table<CoffeeCategoryRow, "slug" | "name", Meta>;
      coffee_articles: Table<
        CoffeeArticleRow,
        "category_id" | "slug" | "title",
        Meta | "search_text",
        [Relationship<"coffee_articles_category_id_fkey", "category_id", "coffee_categories">]
      >;
      coffee_article_relations: Table<
        CoffeeArticleRelationRow,
        "article_id" | "related_article_id",
        "created_at",
        [
          Relationship<"coffee_article_relations_article_id_fkey", "article_id", "coffee_articles">,
          Relationship<
            "coffee_article_relations_related_article_id_fkey",
            "related_article_id",
            "coffee_articles"
          >,
        ]
      >;
      coffee_courses: Table<CoffeeCourseRow, "slug" | "title" | "theme" | "level", Meta>;
      coffee_lessons: Table<
        CoffeeLessonRow,
        "course_id" | "slug" | "title" | "sort_order",
        Meta,
        [
          Relationship<"coffee_lessons_course_id_fkey", "course_id", "coffee_courses">,
          Relationship<"coffee_lessons_article_id_fkey", "article_id", "coffee_articles">,
        ]
      >;
      user_lesson_progress: Table<
        UserLessonProgressRow,
        "lesson_id",
        Meta,
        [Relationship<"user_lesson_progress_lesson_id_fkey", "lesson_id", "coffee_lessons">]
      >;
      user_learned_articles: Table<
        UserArticleMarkRow,
        "article_id",
        "created_at",
        [Relationship<"user_learned_articles_article_id_fkey", "article_id", "coffee_articles">]
      >;
      user_favorite_articles: Table<
        UserArticleMarkRow,
        "article_id",
        "created_at",
        [Relationship<"user_favorite_articles_article_id_fkey", "article_id", "coffee_articles">]
      >;
      quiz_categories: Table<QuizCategoryRow, "slug" | "name", Meta>;
      quiz_questions: Table<
        QuizQuestionRow,
        "category_id" | "difficulty" | "question_type" | "question" | "explanation",
        Meta,
        [
          Relationship<"quiz_questions_category_id_fkey", "category_id", "quiz_categories">,
          Relationship<"quiz_questions_related_article_id_fkey", "related_article_id", "coffee_articles">,
        ]
      >;
      quiz_options: Table<
        QuizOptionRow,
        "question_id" | "label",
        Meta,
        [Relationship<"quiz_options_question_id_fkey", "question_id", "quiz_questions">]
      >;
      quiz_attempts: Table<
        QuizAttemptRow,
        "mode" | "total_questions",
        Meta,
        [Relationship<"quiz_attempts_category_id_fkey", "category_id", "quiz_categories">]
      >;
      quiz_answers: Table<
        QuizAnswerRow,
        never,
        "created_at",
        [
          Relationship<"quiz_answers_attempt_id_fkey", "attempt_id", "quiz_attempts">,
          Relationship<"quiz_answers_question_id_fkey", "question_id", "quiz_questions">,
        ]
      >;
      cafes: Table<CafeRow, "slug" | "name" | "prefecture" | "source_name", Meta>;
      cafe_candidates: Table<
        CafeCandidateRow,
        "osm_type" | "osm_id" | "name" | "prefecture" | "latitude" | "longitude" | "kind",
        Meta,
        [Relationship<"cafe_candidates_cafe_id_fkey", "cafe_id", "cafes">]
      >;
      user_favorite_cafes: Table<
        UserFavoriteCafeRow,
        "cafe_id",
        "created_at",
        [Relationship<"user_favorite_cafes_cafe_id_fkey", "cafe_id", "cafes">]
      >;
      tasting_notes: Table<
        TastingNoteRow,
        "coffee_name",
        Meta | "search_text",
        [Relationship<"tasting_notes_cafe_id_fkey", "cafe_id", "cafes">]
      >;
      green_beans: Table<GreenBeanRow, "name", Meta>;
      brewing_recipes: Table<
        BrewingRecipeRow,
        "name" | "brewer" | "dose_g" | "water_g",
        Meta | "brew_ratio",
        [Relationship<"brewing_recipes_source_recipe_id_fkey", "source_recipe_id", "brewing_recipes">]
      >;
      brewing_recipe_pours: Table<
        BrewingRecipePourRow,
        "recipe_id" | "pour_index" | "water_g",
        Meta,
        [Relationship<"brewing_recipe_pours_recipe_id_fkey", "recipe_id", "brewing_recipes">]
      >;
      roasting_records: Table<
        RoastingRecordRow,
        "bean_name" | "green_weight_g" | "roasted_weight_g",
        Meta | "weight_loss_pct",
        [Relationship<"roasting_records_green_bean_id_fkey", "green_bean_id", "green_beans">]
      >;
      roasting_curve_points: Table<
        RoastingCurvePointRow,
        "record_id" | "elapsed_seconds",
        "created_at",
        [Relationship<"roasting_curve_points_record_id_fkey", "record_id", "roasting_records">]
      >;
    };
    Views: Record<never, never>;
    Functions: {
      is_admin: { Args: Record<never, never>; Returns: boolean };
      answer_quiz_question: {
        Args: { p_question_id: string; p_option_id: string; p_attempt_id?: string };
        Returns: { is_correct: boolean; correct_option_id: string; explanation: string }[];
      };
      admin_get_quiz_options: {
        Args: { p_question_id: string };
        Returns: QuizOptionRow[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
