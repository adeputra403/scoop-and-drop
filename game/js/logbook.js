// Flight logbook: lifetime totals the route book shows — sorties, flight
// hours, hectares saved, villages standing, landings and the best grade.
// In-memory for the session; screenshot staging seeds it deterministically.

export function createLogbook() {
  return {
    sorties: 0, seconds: 0, hectaresSaved: 0, villagesSaved: 0,
    landings: 0, bestLanding: 0, drops: 0, scoops: 0,
    record(result, missionSeconds) {
      this.sorties++;
      this.seconds += missionSeconds;
      this.hectaresSaved += result.hectaresSaved;
      this.villagesSaved += result.villagesSaved;
      if (result.landing > 0) { this.landings++; this.bestLanding = Math.max(this.bestLanding, result.landing); }
    },
    hoursText() {
      const h = Math.floor(this.seconds / 3600), m = Math.floor((this.seconds % 3600) / 60);
      return `${h}:${String(m).padStart(2, '0')}`;
    },
  };
}
