import { useEffect, useState } from "react";

export default function useCatalog(resource, base = "/api/catalog") {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${base}/${resource}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Catalog ${resource}: ${response.status}`);
        return response.json();
      })
      .then((data) => { setItems(data); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") { console.error(error); setStatus("error"); } });
    return () => controller.abort();
  }, [resource, base, revision]);

  return { items, status, reload: () => setRevision((value) => value + 1) };
}
