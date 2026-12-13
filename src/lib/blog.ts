import { createClient } from '@/lib/supabase/server';
import { createClient as createDirectClient } from '@supabase/supabase-js';
import { config } from '@/lib/config';
import type { BlogPost, BlogPostWithRelations, BlogCategory, BlogTag, BlogFilters } from '@/types/blog';
import { GUIDE_SHELF, type GuideCard, type GuideShelfData, type GuideStage } from '@/components/marketing/guides/shelf';

const DEFAULT_PAGE_SIZE = 12;

export async function getBlogPosts(filters: BlogFilters = {}): Promise<{
  posts: BlogPostWithRelations[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const supabase = await createClient();
  const page = filters.page || 1;
  const pageSize = filters.pageSize || DEFAULT_PAGE_SIZE;
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from('blog_posts')
    .select(`
      *,
      category:blog_categories(*),
      tags:blog_post_tags(tag:blog_tags(*))
    `, { count: 'exact' })
    .eq('is_published', true)
    .order('published_at', { ascending: false });

  // Filter by category
  if (filters.category) {
    const { data: category } = await supabase
      .from('blog_categories')
      .select('id')
      .eq('slug', filters.category)
      .single();

    if (category) {
      query = query.eq('category_id', category.id);
    }
  }

  // Filter by tag
  if (filters.tag) {
    const { data: tag } = await supabase
      .from('blog_tags')
      .select('id')
      .eq('slug', filters.tag)
      .single();

    if (tag) {
      const { data: postIds } = await supabase
        .from('blog_post_tags')
        .select('post_id')
        .eq('tag_id', tag.id);

      if (postIds && postIds.length > 0) {
        query = query.in('id', postIds.map(p => p.post_id));
      } else {
        return { posts: [], total: 0, page, pageSize, totalPages: 0 };
      }
    }
  }

  // Search filter
  if (filters.search) {
    query = query.or(`title.ilike.%${filters.search}%,excerpt.ilike.%${filters.search}%`);
  }

  // Apply pagination
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query;

  if (error) {
    console.error('Error fetching blog posts:', error);
    return { posts: [], total: 0, page, pageSize, totalPages: 0 };
  }

  // Transform the nested tags structure
  const posts: BlogPostWithRelations[] = (data || []).map((post: BlogPost & { category: BlogCategory | null, tags: any[] }) => ({
    ...post,
    category: post.category || null,
    tags: post.tags?.map((t: any) => t.tag) || [],
  }));

  const total = count || 0;
  const totalPages = Math.ceil(total / pageSize);

  return { posts, total, page, pageSize, totalPages };
}

// Same as getBlogPosts but uses the direct client without cookies,
// allowing the route to be statically generated (SSG) at build time.
export async function getLatestBlogPostsStatic(limit = 10): Promise<BlogPostWithRelations[]> {
  const supabase = createDirectClient(config.supabase.url, config.supabase.anonKey);

  const { data, error } = await supabase
    .from('blog_posts')
    .select(`
      *,
      category:blog_categories(*),
      tags:blog_post_tags(tag:blog_tags(*))
    `)
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching static blog posts:', error);
    return [];
  }

  return (data || []).map((post: BlogPost & { category: BlogCategory | null, tags: any[] }) => ({
    ...post,
    category: post.category || null,
    tags: post.tags?.map((t: any) => t.tag) || [],
  }));
}

type ShelfRow = {
  slug: string;
  title: string;
  featured_image: string | null;
  featured_image_alt: string | null;
  category: { name: string } | null;
};

/**
 * The homepage guide shelf, in the order GUIDE_SHELF lists it, plus the number
 * of published guides. Selects only card fields, without cookies, so marketing
 * pages stay static.
 */
export async function getGuideShelfStatic(): Promise<GuideShelfData> {
  const supabase = createDirectClient(config.supabase.url, config.supabase.anonKey);
  const fields = 'slug, title, featured_image, featured_image_alt, category:blog_categories(name)';

  const [picked, latest, count] = await Promise.all([
    supabase.from('blog_posts').select(fields).eq('is_published', true).in('slug', GUIDE_SHELF.map((g) => g.slug)),
    supabase.from('blog_posts').select(fields).eq('is_published', true).order('published_at', { ascending: false }).limit(GUIDE_SHELF.length),
    supabase.from('blog_posts').select('id', { count: 'exact', head: true }).eq('is_published', true),
  ]);

  if (picked.error || latest.error) {
    console.error('Error fetching guide shelf:', picked.error || latest.error);
    return { guides: [], total: 0 };
  }

  const toCard = (row: ShelfRow, stage: GuideStage): GuideCard => ({
    slug: row.slug,
    title: row.title,
    image: row.featured_image,
    imageAlt: row.featured_image_alt,
    category: row.category?.name ?? null,
    stage,
  });

  const bySlug = new Map((picked.data as unknown as ShelfRow[]).map((row) => [row.slug, row]));
  const guides = GUIDE_SHELF.flatMap((g) => {
    const row = bySlug.get(g.slug);
    return row ? [toCard(row, g.stage)] : [];
  });

  // Fill gaps (an unpublished pick) with the newest guides, as "while you apply".
  for (const row of latest.data as unknown as ShelfRow[]) {
    if (guides.length >= GUIDE_SHELF.length) break;
    if (!guides.some((g) => g.slug === row.slug)) guides.push(toCard(row, 1));
  }
  guides.sort((a, b) => a.stage - b.stage);

  return { guides, total: count.count ?? guides.length };
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostWithRelations | null> {
  // no cookies: the article page is static (ISR), and reading cookies would make it fail
  const supabase = createDirectClient(config.supabase.url, config.supabase.anonKey);

  const { data, error } = await supabase
    .from('blog_posts')
    .select(`
      *,
      category:blog_categories(*),
      tags:blog_post_tags(tag:blog_tags(*))
    `)
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (error || !data) {
    return null;
  }

  // Transform the nested tags structure
  return {
    ...data,
    category: data.category || null,
    tags: data.tags?.map((t: { tag: BlogTag }) => t.tag) || [],
  } as BlogPostWithRelations;
}

export async function getRelatedPosts(post: BlogPostWithRelations, limit = 3): Promise<BlogPostWithRelations[]> {
  // no cookies: the article page is static (ISR), and reading cookies would make it fail
  const supabase = createDirectClient(config.supabase.url, config.supabase.anonKey);

  // Get all published posts except current one
  const { data: allPosts, error } = await supabase
    .from('blog_posts')
    .select(`
      *,
      category:blog_categories(*),
      tags:blog_post_tags(tag:blog_tags(*))
    `)
    .eq('is_published', true)
    .neq('id', post.id)
    .order('published_at', { ascending: false });

  if (error || !allPosts || allPosts.length === 0) {
    return [];
  }

  // Transform posts
  const transformedPosts: BlogPostWithRelations[] = allPosts.map((p: BlogPost & { category: BlogCategory | null, tags: any[] }) => ({
    ...p,
    category: p.category || null,
    tags: p.tags?.map((t: any) => t.tag) || [],
  }));

  // Current post's tag IDs for comparison
  const currentTagIds = new Set(post.tags?.map(t => t.id) || []);

  // Score each post for relevance
  const scoredPosts = transformedPosts.map(p => {
    let score = 0;

    // Same category: +10 points
    if (post.category_id && p.category_id === post.category_id) {
      score += 10;
    }

    // Shared tags: +3 points per tag
    const postTagIds = p.tags?.map(t => t.id) || [];
    const sharedTags = postTagIds.filter(id => currentTagIds.has(id)).length;
    score += sharedTags * 3;

    // Popularity boost: up to +2 points based on views
    const viewsBoost = Math.min(2, (p.views_count || 0) / 100);
    score += viewsBoost;

    // Recency boost: +1 point for posts within last 30 days
    const publishDate = new Date(p.published_at || p.created_at);
    const daysSincePublish = (Date.now() - publishDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSincePublish < 30) {
      score += 1;
    }

    return { post: p, score };
  });

  // Sort by score (highest first), then by date
  scoredPosts.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return new Date(b.post.published_at || b.post.created_at).getTime() -
           new Date(a.post.published_at || a.post.created_at).getTime();
  });

  // Get top scored posts, ensuring some variety if possible
  const result: BlogPostWithRelations[] = [];
  const usedCategories = new Set<string>();

  // First pass: get highest scored posts with category variety
  for (const { post: p } of scoredPosts) {
    if (result.length >= limit) break;

    // Try to get variety in categories (but don't skip high-scored same-category posts)
    if (result.length < limit - 1 || !usedCategories.has(p.category_id || '')) {
      result.push(p);
      if (p.category_id) usedCategories.add(p.category_id);
    }
  }

  // Fill remaining slots if needed
  if (result.length < limit) {
    for (const { post: p } of scoredPosts) {
      if (result.length >= limit) break;
      if (!result.find(r => r.id === p.id)) {
        result.push(p);
      }
    }
  }

  return result.slice(0, limit);
}

export async function getAllCategories(): Promise<BlogCategory[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('blog_categories')
    .select('*')
    .order('name');

  if (error) {
    console.error('Error fetching categories:', error);
    return [];
  }

  return data || [];
}

export async function getAllTags(): Promise<BlogTag[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('blog_tags')
    .select('*')
    .order('name');

  if (error) {
    console.error('Error fetching tags:', error);
    return [];
  }

  return data || [];
}

export async function incrementPostViews(slug: string): Promise<void> {
  // no cookies: the article page is static (ISR), and reading cookies would make it fail
  const supabase = createDirectClient(config.supabase.url, config.supabase.anonKey);

  await supabase.rpc('increment_blog_post_views', { post_slug: slug });
}

export async function getAllPublishedSlugs(): Promise<string[]> {
  // Use direct Supabase client for build-time access (no cookies needed)
  const supabase = createDirectClient(config.supabase.url, config.supabase.anonKey);

  const { data, error } = await supabase
    .from('blog_posts')
    .select('slug')
    .eq('is_published', true);

  if (error) {
    console.error('Error fetching slugs:', error);
    return [];
  }

  return (data || []).map(post => post.slug);
}
