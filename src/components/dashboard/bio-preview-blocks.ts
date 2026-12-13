export const previewBlockTypes = ["collection", "product", "form"] as const;
export type PreviewBlockType = (typeof previewBlockTypes)[number];

export type PreviewBlock = {
  id: string;
  type: PreviewBlockType;
  title: string;
  description: string;
};

export const previewBlockCopy = {
  collection: { title: "Collection", description: "Group related links" },
  product: { title: "Product", description: "Feature something you sell" },
  form: { title: "Form", description: "Collect interest from visitors" },
} satisfies Record<PreviewBlockType, { title: string; description: string }>;

export function appendPreviewBlocks(root: HTMLElement, blocks: readonly PreviewBlock[]) {
  const list = root.querySelector(".bio-blocks");
  if (!list) {
    return;
  }

  for (const block of blocks) {
    const document = root.ownerDocument;
    const card = document.createElement("article");
    card.className = "bio-preview-sample";

    const label = document.createElement("small");
    label.textContent = previewBlockCopy[block.type].title + " preview";
    const title = document.createElement("strong");
    title.textContent = block.title;
    card.append(label, title);

    if (block.description) {
      const description = document.createElement("p");
      description.textContent = block.description;
      card.append(description);
    }

    const example = document.createElement("span");
    example.className = "bio-preview-sample-action";
    example.textContent = {
      collection: "View links",
      product: "View product",
      form: "Your email address",
    }[block.type];
    card.append(example);
    list.append(card);
  }
}
