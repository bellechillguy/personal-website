import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { Link, routeLoader$, type DocumentHead } from "@builder.io/qwik-city";
import { MacWindow } from "@/components/mac/MacWindow";
import { getPost } from "@/data/blog";

export const usePost = routeLoader$(async (event) => {
  const post = await getPost(event.params.slug);

  if (!post) {
    throw event.error(404, "Post not found");
  }

  return post;
});

export default component$(() => {
  const post = usePost();
  const progressBar = useSignal<HTMLDivElement>();

  useVisibleTask$(({ cleanup }) => {
    const article = document.querySelector<HTMLElement>(".blog-article");
    const bar = progressBar.value;
    const fill = bar?.querySelector<HTMLElement>("span");
    if (!article || !bar || !fill) return;

    let articleTop = 0;
    let scrollRange = 1;
    let frame: number | null = null;

    const updateProgress = () => {
      frame = null;
      const progress = Math.min(1, Math.max(0, (window.scrollY - articleTop) / scrollRange));
      fill.style.transform = `scaleX(${progress})`;
      bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    };

    const scheduleUpdate = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(updateProgress);
    };

    const measureArticle = () => {
      articleTop = article.getBoundingClientRect().top + window.scrollY;
      scrollRange = Math.max(1, article.offsetHeight - window.innerHeight * 0.55);
      scheduleUpdate();
    };

    const observer = new ResizeObserver(measureArticle);
    observer.observe(article);
    measureArticle();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", measureArticle);

    cleanup(() => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", measureArticle);
      observer.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
    });
  });

  return (
    <>
      <div
        ref={progressBar}
        class="blog-reading-progress"
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      >
        <span aria-hidden="true" style={{ transform: "scaleX(0)" }} />
      </div>

      <MacWindow title={post.value.title} maxWidth="940px" bodyClass="blog-post-window">
        <div id="article-top" class="blog-post-shell">
          <nav class="blog-post-toolbar" aria-label="Blog navigation">
            <Link href="/blog" class="blog-back-link">
              <span aria-hidden="true">←</span>
              All articles
            </Link>
          </nav>

          <header class="blog-post-header">
            <h1>{post.value.title}</h1>
            {post.value.hasExplicitExcerpt && <p>{post.value.excerpt}</p>}
          </header>

          <article class="blog-article" dangerouslySetInnerHTML={post.value.htmlContent} />

          <footer class="blog-post-footer">
            <div class="blog-post-footer-actions">
              <Link href="/blog">More articles</Link>
              <a href="#article-top">Back to top ↑</a>
            </div>
          </footer>
        </div>
      </MacWindow>
    </>
  );
});

export const head: DocumentHead = ({ resolveValue }) => {
  const post = resolveValue(usePost);

  return {
    title: `${post.title} - bellechillguy`,
    meta: [
      { name: "description", content: post.excerpt },
      { property: "og:title", content: `${post.title} - bellechillguy` },
      { property: "og:description", content: post.excerpt },
      { property: "og:type", content: "article" },
      { property: "article:published_time", content: post.date },
    ],
  };
};
