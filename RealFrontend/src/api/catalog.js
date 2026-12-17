import { apiRequest } from './http';

/**
 * @typedef {Object} MenuCategory
 * @property {string} id
 * @property {string} code
 * @property {string} name
 * @property {string|null} description
 * @property {boolean} isActive
 */

/**
 * @typedef {Object} MenuItem
 * @property {string} id
 * @property {string} menuCategoryId
 * @property {string} code
 * @property {string} name
 * @property {string|null} description
 * @property {boolean} isActive
 * @property {number} version
 */

/**
 * @typedef {Object} RoutingRule
 * @property {string} id
 * @property {string|null} menuItemId
 * @property {string|null} menuCategoryId
 * @property {string} destinationStationId
 * @property {'ITEM'|'CATEGORY'} matchType
 * @property {number} priority
 * @property {boolean} isActive
 * @property {string} validFrom
 * @property {string|null} validTo
 * @property {number} version
 */

function toMenuCategory(category) {
  return {
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description ?? null,
    isActive: category.isActive,
  };
}

function toMenuItem(item) {
  return {
    id: item.id,
    menuCategoryId: item.menuCategoryId,
    code: item.code,
    name: item.name,
    description: item.description ?? null,
    isActive: item.isActive,
    version: item.version,
  };
}

function toRoutingRule(rule) {
  return {
    id: rule.id,
    menuItemId: rule.menuItemId ?? null,
    menuCategoryId: rule.menuCategoryId ?? null,
    destinationStationId:
      rule.destinationStationId,
    matchType: rule.matchType,
    priority: rule.priority,
    isActive: rule.isActive,
    validFrom: rule.validFrom,
    validTo: rule.validTo ?? null,
    version: rule.version,
  };
}

/**
 * GET /api/menu-categories
 * Loads categories for selection in the product form.
 *
 * @param {{activeOnly?: boolean}} options
 * @returns {Promise<MenuCategory[]>}
 */
export async function loadMenuCategories({
  activeOnly = true,
} = {}) {
  const response = await apiRequest(
    `/api/menu-categories?activeOnly=${activeOnly}`,
  );

  return response.menuCategories.map(
    toMenuCategory,
  );
}

/**
 * POST /api/menu-categories
 * Request: { code, name, description? }
 * Response: the newly created MenuCategory.
 *
 * @param {{code: string, name: string, description?: string}} input
 * @returns {Promise<MenuCategory>}
 */
export async function createMenuCategory({
  code,
  name,
  description,
}) {
  const response = await apiRequest(
    '/api/menu-categories',
    {
      method: 'POST',
      body: {
        code: code.trim(),
        name: name.trim(),
        description:
          description?.trim() || undefined,
      },
    },
  );

  return toMenuCategory(response);
}

export async function loadMenuCategory(menuCategoryId) {
  const response = await apiRequest(
    `/api/menu-categories/${encodeURIComponent(menuCategoryId)}`,
  );

  return toMenuCategory(response);
}

export async function updateMenuCategory({
  menuCategoryId,
  name,
  description,
}) {
  const response = await apiRequest(
    `/api/menu-categories/${encodeURIComponent(menuCategoryId)}`,
    {
      method: 'PATCH',
      body: {
        name: name.trim(),
        description: description.trim(),
      },
    },
  );

  return toMenuCategory(response);
}

export async function deactivateMenuCategory({
  menuCategoryId,
  reason,
}) {
  const response = await apiRequest(
    `/api/menu-categories/${encodeURIComponent(menuCategoryId)}/deactivate`,
    {
      method: 'PATCH',
      body: { reason: reason.trim() },
    },
  );

  return toMenuCategory(response);
}

/**
 * GET /api/menu-items
 * Loads products, optionally restricted to one category.
 *
 * @param {{activeOnly?: boolean, menuCategoryId?: string}} options
 * @returns {Promise<MenuItem[]>}
 */
export async function loadMenuItems({
  activeOnly = true,
  menuCategoryId,
} = {}) {
  const query = new URLSearchParams({
    activeOnly: String(activeOnly),
  });

  if (menuCategoryId) {
    query.set('menuCategoryId', menuCategoryId);
  }

  const response = await apiRequest(
    `/api/menu-items?${query.toString()}`,
  );

  return response.menuItems.map(toMenuItem);
}

/**
 * POST /api/menu-items
 * Request: { menuCategoryId, code, name, description? }
 * Response: the newly created MenuItem.
 *
 * @param {{menuCategoryId: string, code: string, name: string, description?: string}} input
 * @returns {Promise<MenuItem>}
 */
export async function createMenuItem({
  menuCategoryId,
  code,
  name,
  description,
}) {
  const response = await apiRequest(
    '/api/menu-items',
    {
      method: 'POST',
      body: {
        menuCategoryId,
        code: code.trim(),
        name: name.trim(),
        description:
          description?.trim() || undefined,
      },
    },
  );

  return toMenuItem(response);
}

export async function loadMenuItem(menuItemId) {
  const response = await apiRequest(
    `/api/menu-items/${encodeURIComponent(menuItemId)}`,
  );

  return toMenuItem(response);
}

export async function updateMenuItem({
  menuItemId,
  name,
  description,
}) {
  const response = await apiRequest(
    `/api/menu-items/${encodeURIComponent(menuItemId)}`,
    {
      method: 'PATCH',
      body: {
        name: name.trim(),
        description: description.trim(),
      },
    },
  );

  return toMenuItem(response);
}

export async function deactivateMenuItem({
  menuItemId,
  reason,
}) {
  const response = await apiRequest(
    `/api/menu-items/${encodeURIComponent(menuItemId)}/deactivate`,
    {
      method: 'PATCH',
      body: { reason: reason.trim() },
    },
  );

  return toMenuItem(response);
}

/**
 * GET /api/routing-rules
 * Loads the rules that connect products/categories to stations.
 *
 * @param {{activeOnly?: boolean}} options
 * @returns {Promise<RoutingRule[]>}
 */
export async function loadRoutingRules({
  activeOnly = true,
} = {}) {
  const response = await apiRequest(
    `/api/routing-rules?activeOnly=${activeOnly}`,
  );

  return response.routingRules.map(toRoutingRule);
}

/**
 * POST /api/routing-rules
 * Send exactly one of menuItemId or menuCategoryId.
 * Response: the newly created RoutingRule.
 *
 * @param {{menuItemId?: string, menuCategoryId?: string, destinationStationId: string, priority: number, validFrom?: string, validTo?: string}} input
 * @returns {Promise<RoutingRule>}
 */
export async function createRoutingRule({
  menuItemId,
  menuCategoryId,
  destinationStationId,
  priority,
  validFrom,
  validTo,
}) {
  const response = await apiRequest(
    '/api/routing-rules',
    {
      method: 'POST',
      body: {
        menuItemId,
        menuCategoryId,
        destinationStationId,
        priority,
        validFrom,
        validTo,
      },
    },
  );

  return toRoutingRule(response);
}

/**
 * PATCH /api/routing-rules/:routingRuleId/deactivate
 * Keeps the old rule as history, but stops using it for future orders.
 *
 * @param {string} routingRuleId
 * @param {string} reason
 * @returns {Promise<RoutingRule>}
 */
export async function deactivateRoutingRule(
  routingRuleId,
  reason,
) {
  const response = await apiRequest(
    `/api/routing-rules/${routingRuleId}/deactivate`,
    {
      method: 'PATCH',
      body: {
        reason: reason.trim(),
      },
    },
  );

  return toRoutingRule(response);
}
