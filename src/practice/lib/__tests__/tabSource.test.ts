import { labelForTrack } from '../sources/tabSource';

const fakeTrack = (label: string, displaySurface?: string) =>
  ({ label, getSettings: () => ({ displaySurface }) } as unknown as MediaStreamTrack);

test.each([
  ['web-contents-media-stream://123:4', 'browser', 'Shared browser tab'],
  ['P4zac+T20L4gr6fzpkKDlql6+dG4UnHhLA', undefined, 'Shared browser tab'],
  ['', 'window', 'Shared window'],
  ['screen:0:0', 'monitor', 'Shared screen'],
  ['Amazing Grace (My Chains Are Gone) - YouTube', 'browser', 'Amazing Grace (My Chains Are Gone) - YouTube'],
])('labelForTrack(%p, %p) = %p', (label, surface, expected) => {
  expect(labelForTrack(fakeTrack(label, surface))).toBe(expected);
});

test('no track', () => {
  expect(labelForTrack(undefined)).toBe('Shared browser tab');
});
