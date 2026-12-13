import clsx from "clsx";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const renderPageButtons = () => {
    const buttons = [];
    for (let i = 1; i <= totalPages; i += 1) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - 1 && i <= currentPage + 1)
      ) {
        buttons.push(
          <button
            type="button"
            key={i}
            data-ripple
            className={clsx(
              "inline-flex h-11 min-w-11 items-center justify-center border px-4 text-sm font-semibold transition duration-300",
              i === currentPage && "font-bold",
            )}
            style={{
              borderColor: i === currentPage ? "var(--color-accent)" : "var(--color-border)",
              backgroundColor: i === currentPage ? "var(--color-accent)" : "var(--color-bg-primary)",
              color: i === currentPage ? "#fff" : "var(--color-text-secondary)",
            }}
            onClick={() => onPageChange(i)}
          >
            {i}
          </button>
        );
      } else if (
        buttons[buttons.length - 1]?.key !== "..." &&
        (i === 2 ||
          i === totalPages - 1 ||
          i === currentPage - 2 ||
          i === currentPage + 2)
      ) {
        buttons.push(
          <span
            key={`ellipsis-${i}`}
            className=""
            style={{ color: "var(--color-text-muted)" }}
          >
            ...
          </span>
        );
      }
    }
    return buttons;
  };

  return (
    <div className="mt-8 flex flex-col items-center">
      <div className="flex flex-wrap justify-center gap-2 border p-2 backdrop-blur-xl" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-bg-primary)" }}>
        <button
          type="button"
          data-ripple
          className={clsx(
            "inline-flex h-11 items-center justify-center border px-4 text-sm font-semibold transition duration-300",
            currentPage === 1 && "cursor-not-allowed opacity-50",
          )}
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-bg-primary)",
            color: "var(--color-text-secondary)",
          }}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          上一页
        </button>

        {renderPageButtons()}

        <button
          type="button"
          data-ripple
          className={clsx(
            "inline-flex h-11 items-center justify-center border px-4 text-sm font-semibold transition duration-300",
            currentPage === totalPages && "cursor-not-allowed opacity-50",
          )}
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-bg-primary)",
            color: "var(--color-text-secondary)",
          }}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          下一页
        </button>
      </div>
      <div className="mt-3 text-sm" style={{ color: "var(--color-text-muted)" }}>
        {`第 ${currentPage} 页，共 ${totalPages} 页`}
      </div>
    </div>
  );
}
