
export const VALID_PLANS = ["lite", "pro", "team"]
export const VALID_BILLING = ["monthly", "yearly"]

export function validatePlanSelection(planType, billingCycle) {
  const planTypeMap = {
    'lite': 'lite',
    'pro_monthly': 'pro_monthly',
    'pro_yearly': 'pro_yearly',
    'team': 'team'
  };

  const billingCycleMap = {
    'one_time': 'one_time',
    'monthly': 'monthly',
    'yearly': 'yearly'
  };

  const dbPlanType = planTypeMap[planType];
  const dbBillingCycle = billingCycleMap[billingCycle];

  if (!dbPlanType || !dbBillingCycle) {
    return { isValid: false };
  }
  else {
    return { isValid: true };

  }
}


export function buildSignupUrl(planType, billingCycle) {
  const params = new URLSearchParams({
    plan: planType || '',
    billing: billingCycle || '',

  });

  return `/signup?${params.toString()}`;
}



