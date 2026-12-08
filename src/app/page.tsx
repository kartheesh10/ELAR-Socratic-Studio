import { ReadingStudioWorkspace } from "@/components/workspace/ReadingStudioWorkspace";
import { curriculumService } from "@/services/curriculum/curriculumService";

export default function HomePage() {
  const passages = curriculumService.listPassages();
  const defaultPassage = curriculumService.getDefaultPassage();
  const gradeBandConfigs = curriculumService.listGradeBandConfigs();

  return (
    <ReadingStudioWorkspace
      passages={passages}
      defaultPassageId={defaultPassage.id}
      gradeBandConfigs={gradeBandConfigs}
    />
  );
}
