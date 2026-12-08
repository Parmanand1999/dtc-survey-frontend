import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getErrorMessage } from "@/utils/apiError";

// Loads one paged list. reload() asks for it again (after a save).
export const usePagedList = (fetcher, errorText) => {
  const [pagination, setPagination] = useState({ pageIndex: 1, pageSize: 10 });
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, total: 0 });
  const key = JSON.stringify({ page: pagination.pageIndex, limit: pagination.pageSize });

  useEffect(() => {
    let ignore = false;

    fetcher(JSON.parse(key))
      .then((res) => {
        if (!ignore) setResult({ key, data: res.data.data, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, errorText));
        setResult({ key, data: null, total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [key, version, fetcher, errorText]);

  const reload = () => {
    setPagination((p) => ({ ...p, pageIndex: 1 }));
    setVersion((v) => v + 1);
  };

  return { ...result, loading: result.key !== key, pagination, setPagination, reload };
};
