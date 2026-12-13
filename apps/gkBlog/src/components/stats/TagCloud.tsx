interface TagCount {
  name: string;
  count: number;
}

function TagCloud({ tags }: { tags: string[] }) {
  const tagCounts = tags.reduce<Record<string, number>>((acc, tag) => {
    acc[tag] = (acc[tag] || 0) + 1;
    return acc;
  }, {});

  const sortedTags: TagCount[] = Object.entries(tagCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      if (a.name === b.name) return 0;
      return a.name < b.name ? -1 : 1;
    });

  return (
    <div className="tag-cloud-tags flex flex-wrap gap-2">
      {sortedTags.map(({ name, count }) => (
        <a
          key={name}
          href={`/blog/tag/${encodeURIComponent(name.toLowerCase())}`}
          className="inline-flex items-center transition-transform hover:-translate-y-0.5"
          style={{ textDecoration: "none" }}
        >
          <span
            className="tag-cloud-tag px-2.5 py-1"
            style={{
              fontFamily: "var(--font-label)",
              fontSize: "0.75rem",
              fontWeight: 600,
              letterSpacing: "0.02em",
            }}
          >
            {name}
          </span>
          <span
            className="tag-cloud-count px-2 py-1 tabular-nums text-center"
            style={{
              fontFamily: "var(--font-label)",
              fontSize: "0.75rem",
              fontWeight: 700,
              minWidth: "1.5rem",
            }}
          >
            {count}
          </span>
        </a>
      ))}
    </div>
  );
}

export default TagCloud;
