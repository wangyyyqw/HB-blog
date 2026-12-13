import { useRouter } from "next/router";
import { useCallback, useEffect, useState } from "react";

const parsePage = (
  value: string | string[] | undefined,
  totalPages: number,
) => {
  const rawPage = Array.isArray(value) ? value[0] : value;
  const parsedPage = Number.parseInt(rawPage || "1", 10);

  if (Number.isNaN(parsedPage) || parsedPage < 1 || parsedPage > totalPages) {
    return 1;
  }

  return parsedPage;
};

function useRoutedPagination({
  totalPages,
  basePath,
}: {
  totalPages: number;
  basePath: string;
}) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(parsePage(router.query.page, totalPages));
  }, [router.query.page, totalPages]);

  const handlePageChange = useCallback(
    (page: number) => {
      const nextPage = Math.min(Math.max(page, 1), Math.max(totalPages, 1));
      const href = nextPage === 1 ? basePath : `${basePath}?page=${nextPage}`;

      setCurrentPage(nextPage);
      router.push(href);
    },
    [basePath, router, totalPages],
  );

  return {
    currentPage,
    handlePageChange,
  };
}

export default useRoutedPagination;
