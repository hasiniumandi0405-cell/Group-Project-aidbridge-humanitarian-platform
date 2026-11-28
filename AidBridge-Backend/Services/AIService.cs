
using AidBridge.API.Data;
using AidBridge.API.Models;
using AidBridge.API.DTOs;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace AidBridge.API.Services
{
    public class AIService : IAIService
    {
        private readonly AidBridgeDbContext _context;

        public AIService(AidBridgeDbContext context)
        {
            _context = context;
        }

        // STEP 1: EVALUATE REQUEST
        public async Task<AIRecommendation> EvaluateRequestAsync(
            AssistanceRequest request)
        {
            // Calculate priority score
            int priorityScore = CalculatePriorityScore(request);
            priorityScore = Math.Min(priorityScore + (request.PeopleCount >= 10 ? 10 : 0), 100);
            // Detect potential duplicate requests
            var duplicates = await DetectPotentialDuplicatesAsync(
                request.Description,
                request.Lat,
                request.Lng);

            // Find suitable shelter
            var matchedShelter = await FindBestShelterAsync(request);

            // Find suitable resource
            var matchedResource = await FindBestResourceAsync(
                request.Category);

            // Calculate input completeness indicator
            double confidence = CalculateInputCompleteness(request);

            // Generate explanation
            string rationale =
                $"Rule-based triage score: {priorityScore}. " +
                $"Urgency: {request.Urgency}. " +
                $"People affected: {request.PeopleCount}. " +
                $"Potential duplicates found: {duplicates.Count}. " +
                $"Suitable shelter: {(matchedShelter?.Name ?? "Not available")}. " +
                $"Resource: {(matchedResource?.Name ?? "Not available")}.";

            var recommendation = new AIRecommendation
            {
                RequestId = request.Id,

                RecommendedCategory = request.Category,

                RecommendedPriorityScore = priorityScore,

                Confidence = confidence,

                Rationale = rationale,

                IsDuplicate = duplicates.Count > 0,

                MatchedShelterId = matchedShelter?.Id ?? string.Empty,

                MatchedResourceId = matchedResource?.Id ?? string.Empty,

                GeneratedAt = DateTime.UtcNow
            };

            _context.AIRecommendations.Add(recommendation);

            await _context.SaveChangesAsync();

            return recommendation;
        }

        // STEP 2: PRIORITY SCORING
        private static int CalculatePriorityScore(
            AssistanceRequest request)
        {
            int score = 25;

            // Urgency scoring
            if (string.Equals(request.Urgency, "Critical",
                StringComparison.OrdinalIgnoreCase))
            {
                score += 50;
            }
            else if (string.Equals(request.Urgency, "High",
                StringComparison.OrdinalIgnoreCase))
            {
                score += 35;
            }
            else if (string.Equals(request.Urgency, "Medium",
                StringComparison.OrdinalIgnoreCase))
            {
                score += 20;
            }
            else if (string.Equals(request.Urgency, "Low",
                StringComparison.OrdinalIgnoreCase))
            {
                score += 5;
            }

            // Number of affected people
            if (request.PeopleCount >= 10)
            {
                score += 15;
            }
            else if (request.PeopleCount >= 5)
            {
                score += 10;
            }
            else if (request.PeopleCount >= 3)
            {
                score += 5;
            }

            // Vulnerability flags
            score += Math.Min(
                CountVulnerabilityFlags(request.VulnerabilityFlagsJson) * 5,
                10);

            return Math.Clamp(score, 0, 100);
        }

        private static int CountVulnerabilityFlags(string? json)
        {
            if (string.IsNullOrWhiteSpace(json))
                return 0;

            try
            {
                using var document = JsonDocument.Parse(json);

                if (document.RootElement.ValueKind != JsonValueKind.Array)
                    return 0;

                return document.RootElement
                    .EnumerateArray()
                    .Count(item =>
                        item.ValueKind == JsonValueKind.String &&
                        !string.IsNullOrWhiteSpace(item.GetString()));
            }
            catch (JsonException)
            {
                return 0;
            }
        }

        // STEP 3: INPUT COMPLETENESS INDICATOR
        private static double CalculateInputCompleteness(
            AssistanceRequest request)
        {
            double score = 0;

            if (!string.IsNullOrWhiteSpace(request.Urgency))
                score += 0.25;

            if (!string.IsNullOrWhiteSpace(request.Category))
                score += 0.20;

            if (!string.IsNullOrWhiteSpace(request.Description))
                score += 0.20;

            if (request.PeopleCount > 0)
                score += 0.15;

            if (request.Lat >= -90 && request.Lat <= 90 &&
                request.Lng >= -180 && request.Lng <= 180 &&
                !(request.Lat == 0 && request.Lng == 0))
            {
                score += 0.20;
            }

            return Math.Round(score, 2);
        }

        // STEP 4: FIND BEST SHELTER
        private async Task<Shelter?> FindBestShelterAsync(
            AssistanceRequest request)
        {
            var shelters = await _context.Shelters
                .AsNoTracking()
                .Where(s => s.TotalCapacity > s.Occupied)
                .ToListAsync();

            var suitableShelters = shelters
                .Where(s =>
                    string.Equals(
                        s.Status,
                        "Active",
                        StringComparison.OrdinalIgnoreCase)
                    &&
                    s.TotalCapacity - s.Occupied >=
                    Math.Max(1, request.PeopleCount))
                .ToList();

            if (!suitableShelters.Any())
                return null;

            // Select nearest suitable shelter
            if (request.Lat >= -90 && request.Lat <= 90 &&
                request.Lng >= -180 && request.Lng <= 180 &&
                !(request.Lat == 0 && request.Lng == 0))
            {
                return suitableShelters
                    .OrderBy(s => CalculateDistance(
                        request.Lat,
                        request.Lng,
                        s.Lat,
                        s.Lng))
                    .FirstOrDefault();
            }

            // Without valid coordinates, select most available
            return suitableShelters
                .OrderByDescending(s => s.TotalCapacity - s.Occupied)
                .FirstOrDefault();
        }

        // STEP 5: FIND BEST RESOURCE
        private async Task<Resource?> FindBestResourceAsync(
            string category)
        {
            string[] keywords;

            if (category.Contains("shelter",
                StringComparison.OrdinalIgnoreCase))
            {
                keywords = new[]
                {
                    "shelter", "tent", "blanket",
                    "bedding", "water", "food"
                };
            }
            else if (category.Contains("medical",
                StringComparison.OrdinalIgnoreCase))
            {
                keywords = new[]
                {
                    "medical", "medicine", "health",
                    "first aid", "insulin"
                };
            }
            else if (category.Contains("food",
                StringComparison.OrdinalIgnoreCase))
            {
                keywords = new[] { "food", "ration", "meal" };
            }
            else if (category.Contains("water",
                StringComparison.OrdinalIgnoreCase))
            {
                keywords = new[] { "water", "drinking" };
            }
            else if (category.Contains("clothing",
                StringComparison.OrdinalIgnoreCase))
            {
                keywords = new[] { "clothing", "clothes", "wear" };
            }
            else
            {
                keywords = new[] { category };
            }

            var resources = await _context.Resources
                .AsNoTracking()
                .Where(r => r.AvailableQuantity > 0)
                .ToListAsync();

            return resources
                .Select(resource => new
                {
                    Resource = resource,

                    MatchScore = keywords.Count(keyword =>
                        resource.Name.Contains(
                            keyword,
                            StringComparison.OrdinalIgnoreCase)
                        ||
                        resource.Category.Contains(
                            keyword,
                            StringComparison.OrdinalIgnoreCase))
                })
                .Where(x => x.MatchScore > 0)
                .OrderByDescending(x => x.MatchScore)
                .ThenByDescending(x => x.Resource.AvailableQuantity)
                .Select(x => x.Resource)
                .FirstOrDefault();
        }

        // STEP 6: DETECT POTENTIAL DUPLICATES
        public async Task<List<AssistanceRequest>>
            DetectPotentialDuplicatesAsync(
                string description,
                double lat,
                double lng)
        {
            if (string.IsNullOrWhiteSpace(description) ||
                lat < -90 || lat > 90 ||
                lng < -180 || lng > 180 ||
                (lat == 0 && lng == 0))
            {
                return new List<AssistanceRequest>();
            }

            const double locationThreshold = 0.006;

            var candidates = await _context.Requests
                .AsNoTracking()
                .Where(r =>
                    r.Lat >= lat - locationThreshold &&
                    r.Lat <= lat + locationThreshold &&
                    r.Lng >= lng - locationThreshold &&
                    r.Lng <= lng + locationThreshold)
                .ToListAsync();

            var requestTokens = GetMeaningfulTokens(description);

            if (requestTokens.Count == 0)
                return new List<AssistanceRequest>();

            return candidates
                .Where(candidate =>
                {
                    var candidateTokens =
                        GetMeaningfulTokens(candidate.Description);

                    if (candidateTokens.Count == 0)
                        return false;

                    int commonTokens =
                        requestTokens.Intersect(candidateTokens).Count();

                    int totalTokens =
                        requestTokens.Union(candidateTokens).Count();

                    double similarity = totalTokens == 0
                        ? 0
                        : (double)commonTokens / totalTokens;

                    return similarity >= 0.35;
                })
                .ToList();
        }

        private static HashSet<string> GetMeaningfulTokens(
            string? description)
        {
            char[] separators =
            {
                ' ', '.', ',', ';', ':', '!', '?',
                '-', '_', '/', '\\', '\r', '\n',
                '(', ')', '[', ']'
            };

            var stopWords = new HashSet<string>(
                new[]
                {
                    "the", "and", "for", "are", "was",
                    "with", "from", "this", "that",
                    "has", "have", "need", "needs"
                },
                StringComparer.OrdinalIgnoreCase);

            return (description ?? string.Empty)
                .ToLowerInvariant()
                .Split(separators,
                    StringSplitOptions.RemoveEmptyEntries)
                .Where(word =>
                    word.Length > 2 &&
                    !stopWords.Contains(word))
                .ToHashSet();
        }

        // STEP 7: RECORD HUMAN DECISION

        // STEP 7: RECORD HUMAN DECISION
        public async Task<AIDecisionAudit> RecordHumanDecisionAsync(
            HumanDecisionDto dto)
        {
            // Validate Request ID
            var requestId = dto.RequestId?.Trim();

            if (string.IsNullOrWhiteSpace(requestId))
            {
                throw new ArgumentException("Request ID is required.");
            }

            // Validate Decision
            var decisionText = dto.Decision?.Trim();

            string decision;

            if (string.Equals(
                decisionText, "Approved",
                StringComparison.OrdinalIgnoreCase))
            {
                decision = "Approved";
            }
            else if (string.Equals(
                decisionText, "Rejected",
                StringComparison.OrdinalIgnoreCase))
            {
                decision = "Rejected";
            }
            else
            {
                throw new ArgumentException(
                    "Decision must be Approved or Rejected.");
            }

            // Find the original emergency request
            var request = await _context.Requests
                .FirstOrDefaultAsync(r => r.Id == requestId);

            if (request == null)
            {
                throw new KeyNotFoundException(
                    $"Request {requestId} was not found.");
            }

            // Get the latest AI recommendation
            var recommendation = await _context.AIRecommendations
                .AsNoTracking()
                .Where(r => r.RequestId == requestId)
                .OrderByDescending(r => r.GeneratedAt)
                .FirstOrDefaultAsync();

            // Update the original request status
            request.Status = decision;

            // Create the human decision audit
            var audit = new AIDecisionAudit
            {
                RequestId = requestId,

                AIRecommendation = recommendation == null
                    ? "No AI recommendation available"
                    : recommendation.Rationale,

                AIConfidence = recommendation?.Confidence ?? 0,

                HumanDecision = decision,

                DecidedBy = string.IsNullOrWhiteSpace(dto.OfficerEmail)
                    ? "coordinator@aidbridge.org"
                    : dto.OfficerEmail.Trim(),

                DecisionTimestamp = DateTime.UtcNow,

                Notes = dto.Notes?.Trim() ?? string.Empty
            };

            _context.AIDecisionAudits.Add(audit);

            // Save request status and audit record together
            await _context.SaveChangesAsync();

            return audit;
        }


        // STEP 8: CRISIS FORECAST
        public async Task<object> GenerateCrisisForecastAsync()
        {
            var pendingRequests = await _context.Requests
                .AsNoTracking()
                .Where(r => r.Status == "Pending Review")
                .Select(r => new
                {
                    r.Urgency,
                    r.PeopleCount
                })
                .ToListAsync();

            var shelters = await _context.Shelters
                .AsNoTracking()
                .Where(s => s.Status == "Active")
                .Select(s => new
                {
                    s.TotalCapacity,
                    s.Occupied
                })
                .ToListAsync();

            int unresolvedCases = pendingRequests.Count;

            int criticalCases = pendingRequests.Count(r =>
                r.Urgency == "Critical");

            int affectedPeople = pendingRequests.Sum(r =>
                Math.Max(0, r.PeopleCount));

            int availableShelterSpaces = shelters.Sum(s =>
                Math.Max(0, s.TotalCapacity - s.Occupied));

            string deficitRisk =
                unresolvedCases > 5 ||
                criticalCases >= 3 ||
                affectedPeople > availableShelterSpaces
                    ? "Elevated"
                    : "Normal";

            return new
            {
                ForecastTimestamp = DateTime.UtcNow,
                UnresolvedCases = unresolvedCases,
                CriticalCases = criticalCases,
                AffectedPeople = affectedPeople,
                AvailableShelterSpaces = availableShelterSpaces,
                DeficitRisk = deficitRisk
            };
        }

        // STEP 9: CALCULATE DISTANCE
        private static double CalculateDistance(
            double lat1,
            double lon1,
            double lat2,
            double lon2)
        {
            const double earthRadius = 6371;

            double dLat = DegreesToRadians(lat2 - lat1);
            double dLon = DegreesToRadians(lon2 - lon1);

            double a =
                Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(DegreesToRadians(lat1)) *
                Math.Cos(DegreesToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

            double c = 2 * Math.Atan2(
                Math.Sqrt(a),
                Math.Sqrt(1 - a));

            return earthRadius * c;
        }

        private static double DegreesToRadians(double degrees)
        {
            return degrees * (Math.PI / 180);
        }
    }
}
