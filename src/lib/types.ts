export type Country = "Singapore" | "Malaysia";

export type Store = {
  code: string;
  name: string;
};

export type Slide = {
  index: number;
  image: string;
  notes: string;
};

export type QuizQuestion = {
  section: string;
  q: string;
  options: string[];
  answer: number;
  why: string;
};

export type PublicQuizQuestion = {
  section: string;
  q: string;
  options: string[];
};

export type Brand = {
  slug: string;
  name: string;
  subtitle: string;
  availability: string;
  stores: string;
  skus_summary: string;
  sg_rsp: string;
  my_rsp: string;
  slide_count: number;
  slides: Slide[];
  videos: string[];
  pass_mark: number;
  quiz: QuizQuestion[];
};

export type SeedData = {
  stores: {
    Singapore: Store[];
    Malaysia: Store[];
  };
  brands: Brand[];
};

export type SubmissionRow = {
  id: string;
  submitted_at: string;
  submitted_at_sgt: string;
  staff_name: string;
  staff_id: string | null;
  country: string;
  store_code: string;
  store_name: string;
  brand_slug: string;
  brand_name: string;
  score: number;
  total_questions: number;
  percentage: string | number;
  result: string;
  answers_json: unknown;
  missed_json: unknown;
};
