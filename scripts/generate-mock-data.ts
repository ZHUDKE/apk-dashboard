/**
 * Generates deterministic synthetic data for the mock REST API.
 *
 *   npm run mock:generate
 *
 * Output goes to src/mocks/data and is committed. Nothing here is real malware data:
 * hashes are random hex strings, package names are invented and verdicts are random.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CallGraph, CallGraphNodeKind, FeatureImportance, Sample, SampleSource } from '../src/shared/types/domain';

const SEED = 20260417;
const SAMPLE_COUNT = 60;
const MALWARE_SHARE = 0.6;
const GRAPH_COUNT = 4;

const FAMILIES = ['Joker', 'Anatsa', 'Hydra', 'Cerberus', 'SpyNote', 'FluBot', 'Triada', 'Hiddad'];
const SOURCES: SampleSource[] = ['Droidware2026', 'AndroZoo', 'vx-underground'];

const PACKAGE_PREFIXES = ['com', 'com', 'com', 'org', 'io', 'net'];
const PACKAGE_VENDORS = [
  'example',
  'brightapps',
  'pocketlabs',
  'tinytools',
  'quicksoft',
  'novaapps',
  'skyline',
  'greenbyte',
  'mobilezen',
  'pixelforge',
];
const PACKAGE_APPS = [
  'flashlight',
  'qrscanner',
  'pdfreader',
  'wallpaper',
  'cleaner',
  'vpnfree',
  'weather',
  'fitness',
  'translator',
  'keyboard',
  'photoeditor',
  'battery',
  'notes',
  'musicplayer',
  'filemanager',
  'compass',
  'recorder',
  'calculator',
  'horoscope',
  'banking.helper',
];

const APP_METHODS = [
  'MainActivity.onCreate',
  'MainActivity.onResume',
  'SplashActivity.onCreate',
  'BootReceiver.onReceive',
  'SmsReceiver.onReceive',
  'SyncService.onStartCommand',
  'PayloadLoader.decrypt',
  'PayloadLoader.load',
  'ConfigClient.fetch',
  'CommandHandler.dispatch',
  'OverlayManager.show',
  'ContactsUploader.run',
  'Utils.getDeviceInfo',
  'Utils.isEmulator',
  'Analytics.track',
  'Notifier.post',
  'AccessibilityHelper.onEvent',
  'Updater.downloadApk',
];

const FRAMEWORK_METHODS = [
  'Context.startService',
  'Context.getSystemService',
  'Activity.startActivity',
  'Handler.postDelayed',
  'Intent.<init>',
  'SharedPreferences.edit',
  'PackageManager.getInstalledPackages',
  'AlarmManager.setRepeating',
  'HttpURLConnection.connect',
  'JSONObject.<init>',
  'Base64.decode',
  'File.<init>',
  'Thread.start',
  'Log.d',
];

const SENSITIVE_APIS = [
  'SmsManager.sendTextMessage',
  'TelephonyManager.getDeviceId',
  'TelephonyManager.getLine1Number',
  'DexClassLoader.loadClass',
  'Runtime.exec',
  'ContentResolver.query(Contacts)',
  'LocationManager.getLastKnownLocation',
  'AccessibilityService.performGlobalAction',
  'WindowManager.addView(TYPE_APPLICATION_OVERLAY)',
  'DevicePolicyManager.lockNow',
  'Camera.open',
  'AudioRecord.startRecording',
  'Cipher.doFinal',
  'NotificationListenerService.getActiveNotifications',
];

const IMPORTANCE_FEATURES = [
  'permission.SEND_SMS',
  'api.DexClassLoader',
  'graph.embedding_dim_12',
  'permission.BIND_ACCESSIBILITY_SERVICE',
  'api.Runtime.exec',
  'graph.sensitive_api_reachability',
  'permission.READ_CONTACTS',
  'graph.embedding_dim_47',
  'manifest.receiver_BOOT_COMPLETED',
  'api.Cipher.doFinal',
];

/** mulberry32: small seeded PRNG, enough for reproducible fixtures. */
function createRandom(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T,
    shuffle: <T>(items: readonly T[]): T[] => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
      }
      return copy;
    },
  };
}

const rnd = createRandom(SEED);

function randomHex(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += Math.floor(rnd.next() * 16).toString(16);
  return out;
}

function randomDate(): string {
  // 2025-01-01 .. 2026-11-30
  const start = Date.UTC(2025, 0, 1);
  const end = Date.UTC(2026, 10, 30);
  const time = start + Math.floor(rnd.next() * (end - start));
  return new Date(time).toISOString();
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function generateSamples(): Sample[] {
  const malwareCount = Math.round(SAMPLE_COUNT * MALWARE_SHARE);
  const verdicts = rnd.shuffle([
    ...Array<'malware'>(malwareCount).fill('malware'),
    ...Array<'benign'>(SAMPLE_COUNT - malwareCount).fill('benign'),
  ]);
  const usedPackages = new Set<string>();

  return verdicts
    .map((verdict): Sample => {
      const randomPackage = () =>
        `${rnd.pick(PACKAGE_PREFIXES)}.${rnd.pick(PACKAGE_VENDORS)}.${rnd.pick(PACKAGE_APPS)}`;
      let packageName = randomPackage();
      while (usedPackages.has(packageName)) packageName = randomPackage();
      usedPackages.add(packageName);

      const isMalware = verdict === 'malware';
      return {
        sha256: randomHex(64),
        packageName,
        firstSeen: randomDate(),
        sizeKb: rnd.int(600, 48000),
        verdict,
        family: isMalware ? rnd.pick(FAMILIES) : null,
        confidence: round(isMalware ? 0.52 + rnd.next() * 0.47 : 0.5 + rnd.next() * 0.49),
        source: rnd.pick(SOURCES),
        hasGraph: false,
      };
    })
    .sort((a, b) => b.firstSeen.localeCompare(a.firstSeen));
}

function generateGraph(sha256: string): CallGraph {
  const nodeTotal = rnd.int(15, 40);
  const entryCount = rnd.int(2, 3);
  const appCount = Math.max(entryCount + 2, Math.round(nodeTotal * 0.4));
  const sensitiveCount = Math.max(3, Math.round(nodeTotal * 0.25));
  const frameworkCount = nodeTotal - appCount - sensitiveCount;

  const make = (labels: string[], kind: CallGraphNodeKind, prefix: string) =>
    labels.map((label, index) => ({ id: `${prefix}${index}`, label, kind }));

  const appNodes = make(rnd.shuffle(APP_METHODS).slice(0, appCount), 'app', 'a');
  const frameworkNodes = make(rnd.shuffle(FRAMEWORK_METHODS).slice(0, frameworkCount), 'framework', 'f');
  const sensitiveNodes = make(rnd.shuffle(SENSITIVE_APIS).slice(0, sensitiveCount), 'sensitive_api', 's');

  const entries = appNodes.slice(0, entryCount);
  const inner = appNodes.slice(entryCount);
  const sinks = [...frameworkNodes, ...sensitiveNodes];
  const edges = new Map<string, { source: string; target: string }>();
  const addEdge = (source: string, target: string) => edges.set(`${source}->${target}`, { source, target });

  // Every inner app method is called by at least one entry point.
  inner.forEach((node) => addEdge(rnd.pick(entries).id, node.id));
  // Some inner methods call other inner methods further down the list.
  inner.forEach((node, index) => {
    const later = inner.slice(index + 1);
    if (later.length > 0 && rnd.next() < 0.35) addEdge(node.id, rnd.pick(later).id);
  });
  // Every framework or sensitive API is reached from at least one app method.
  sinks.forEach((node) => addEdge(rnd.pick(inner.length > 0 ? inner : entries).id, node.id));
  // A few extra calls make the graph less tree-like.
  for (let i = 0; i < Math.round(nodeTotal / 4); i += 1) {
    addEdge(rnd.pick(appNodes).id, rnd.pick(sinks).id);
  }

  return {
    sha256,
    nodes: [...appNodes, ...frameworkNodes, ...sensitiveNodes],
    edges: [...edges.values()],
  };
}

function generateImportance(): FeatureImportance[] {
  let weight = 0.32;
  return IMPORTANCE_FEATURES.map((feature) => {
    const importance = round(weight * (0.85 + rnd.next() * 0.3));
    weight *= 0.78;
    return { feature, importance };
  }).sort((a, b) => b.importance - a.importance);
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'mocks', 'data');
  const graphDir = join(root, 'graphs');
  mkdirSync(graphDir, { recursive: true });
  for (const file of readdirSync(graphDir)) rmSync(join(graphDir, file));

  const samples = generateSamples();
  const graphSamples = rnd.shuffle(samples.filter((s) => s.verdict === 'malware')).slice(0, GRAPH_COUNT);
  for (const sample of graphSamples) {
    sample.hasGraph = true;
    const graph = generateGraph(sample.sha256);
    writeFileSync(join(graphDir, `${sample.sha256}.json`), `${JSON.stringify(graph, null, 2)}\n`);
  }

  writeFileSync(join(root, 'samples.json'), `${JSON.stringify(samples, null, 2)}\n`);
  writeFileSync(join(root, 'importance.json'), `${JSON.stringify(generateImportance(), null, 2)}\n`);

  const malware = samples.filter((s) => s.verdict === 'malware').length;
  console.log(
    `Generated ${samples.length} samples (${malware} malware, ${samples.length - malware} benign), ` +
      `${graphSamples.length} call graphs and ${IMPORTANCE_FEATURES.length} feature importances in ${root}`,
  );
}

main();
