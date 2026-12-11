import { connectHost, type JsonValue } from "@openchamber/sdk";
import { collapsePanel, readPetContribution, type PetModalState, type PetSpec } from "chamberpets";

const KEY = "chamberpets.modal";
const root = document.querySelector<HTMLElement>("#pet");
if (!root) throw new Error("Pet modal root is missing");
const petRoot: HTMLElement = root;
const face = document.querySelector<HTMLImageElement>("#face");

const readPets = (value: JsonValue): PetSpec[] => {
  if (!Array.isArray(value)) return [];
  const pets: PetSpec[] = [];
  for (const item of value) {
    const pet = readPetContribution(item);
    if (pet) pets.push(pet);
  }
  return pets;
};

const readModal = (value: JsonValue | undefined): PetModalState | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (typeof value.open !== "boolean" || typeof value.panelOpen !== "boolean") return null;
  return { open: value.open, panelOpen: value.panelOpen, pets: readPets(value.pets ?? []) };
};

const host = connectHost();
host.onReady(() => {
  document.documentElement.style.visibility = "visible";
  void refresh();
});

async function refresh(): Promise<void> {
  const stored = await host.storage.get(KEY).catch(() => undefined);
  const modal = readModal(stored);
  if (!modal) {
    petRoot.hidden = true;
    return;
  }
  const stayed = collapsePanel(modal);
  petRoot.hidden = !stayed.open;
  const pet = stayed.pets[0];
  if (face && pet) face.alt = pet.title ?? "Penny";
}

setInterval(() => void refresh(), 1000);
void refresh();
