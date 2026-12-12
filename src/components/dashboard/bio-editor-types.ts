import type { Dispatch, SetStateAction } from "react";
import type { BioDraft } from "./bio-model";

export type BioDraftEditorProps = {
  draft: BioDraft;
  onChange: Dispatch<SetStateAction<BioDraft>>;
};
