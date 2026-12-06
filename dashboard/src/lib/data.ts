import anomalyJson from "@/data/anomaly.json";
import fedbatchJson from "@/data/fedbatch.json";
import kineticsJson from "@/data/kinetics.json";
import methodsJson from "@/data/methods.json";
import modelJson from "@/data/model.json";
import optimizationJson from "@/data/optimization.json";
import overviewJson from "@/data/overview.json";
import sensitivityJson from "@/data/sensitivity.json";
import type {
  Anomaly,
  Fedbatch,
  Kinetics,
  Methods,
  ModelDefaults,
  Optimization,
  Overview,
  Sensitivity,
} from "./types";

export const overview = overviewJson as unknown as Overview;
export const kinetics = kineticsJson as unknown as Kinetics;
export const fedbatch = fedbatchJson as unknown as Fedbatch;
export const optimization = optimizationJson as unknown as Optimization;
export const anomaly = anomalyJson as unknown as Anomaly;
export const sensitivity = sensitivityJson as unknown as Sensitivity;
export const methods = methodsJson as unknown as Methods;
export const model = modelJson as unknown as ModelDefaults;

export const scenarios = fedbatch.scenarios.scenarios;
export const referenceScenario = fedbatch.scenarios.reference;
