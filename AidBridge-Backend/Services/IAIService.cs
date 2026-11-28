using AidBridge.API.Models;
using AidBridge.API.DTOs;

namespace AidBridge.API.Services
{
    public interface IAIService
    {
        Task<AIRecommendation> EvaluateRequestAsync(AssistanceRequest request);
        Task<AIDecisionAudit> RecordHumanDecisionAsync(HumanDecisionDto dto);
        Task<List<AssistanceRequest>> DetectPotentialDuplicatesAsync(string description, double lat, double lng);
        Task<object> GenerateCrisisForecastAsync();
    }
}