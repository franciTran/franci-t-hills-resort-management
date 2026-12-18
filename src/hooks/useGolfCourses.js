import useCatalog from "./useCatalog";

export default function useGolfCourses() {
  const { items, status } = useCatalog("courses", "/api/golf");
  return { courses: items, status };
}
