import { Router } from 'express';
import { prisma } from '../prisma';
import { calculateProjectResult } from '../services/projectService';

const router = Router();

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        alternatives: true,
        criteria: true,
        decisionMakers: true,
        competitors: true,
        scores: true,
        weights: true,
        scoreOverrides: true
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = calculateProjectResult(project);
    res.json({ project, result });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const project = await prisma.project.create({ data: {} });
    res.json({ id: project.id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/calculate', async (req, res) => {
  try {
    const { projectId, state } = req.body;
    
    const scoreData: any[] = [];
    if (state.scores) {
      for (const dmId of Object.keys(state.scores)) {
        const dmScores = state.scores[dmId];
        for (let i = 0; i < state.alternatives.length; i++) {
          for (let j = 0; j < state.criteria.length; j++) {
            const val = dmScores[i]?.[j];
            if (val !== undefined) {
              scoreData.push({
                projectId, dmId,
                altId: state.alternatives[i].id,
                critId: state.criteria[j].id,
                value: val
              });
            }
          }
        }
      }
    }

    const weightData: any[] = [];
    if (state.weights) {
      for (const dmId of Object.keys(state.weights)) {
        const dmWeights = state.weights[dmId];
        for (let j = 0; j < state.criteria.length; j++) {
          const val = dmWeights[j];
          if (val !== undefined) {
            weightData.push({
              projectId, dmId,
              critId: state.criteria[j].id,
              value: val
            });
          }
        }
      }
    }

    const overrideData: any[] = [];
    if (state.scoreOverrides) {
      for (const dmId of Object.keys(state.scoreOverrides)) {
        const dmOverrides = state.scoreOverrides[dmId];
        for (let i = 0; i < state.alternatives.length; i++) {
          for (let j = 0; j < state.criteria.length; j++) {
            const val = dmOverrides[i]?.[j];
            if (val !== undefined) {
              overrideData.push({
                projectId, dmId,
                altId: state.alternatives[i].id,
                critId: state.criteria[j].id,
                isOverridden: val
              });
            }
          }
        }
      }
    }

    await prisma.$transaction([
      prisma.alternative.deleteMany({ where: { projectId } }),
      prisma.criterion.deleteMany({ where: { projectId } }),
      prisma.decisionMaker.deleteMany({ where: { projectId } }),
      prisma.competitor.deleteMany({ where: { projectId } }),
      prisma.score.deleteMany({ where: { projectId } }),
      prisma.weight.deleteMany({ where: { projectId } }),
      prisma.scoreOverride.deleteMany({ where: { projectId } }),
      
      prisma.project.update({
        where: { id: projectId },
        data: {
          costData: JSON.stringify(state.costData || {}),
          demandData: JSON.stringify(state.demandData || {}),
          optimizationWeights: JSON.stringify(state.optimizationWeights || {}),
        }
      }),

      prisma.alternative.createMany({
        data: state.alternatives.map((a: any) => ({ projectId, id: a.id, name: a.name }))
      }),
      prisma.criterion.createMany({
        data: state.criteria.map((c: any) => ({ 
          projectId, id: c.id, name: c.name, type: c.type, 
          weight: c.weight ?? 1.0 
        }))
      }),
      prisma.decisionMaker.createMany({
        data: state.decisionMakers.map((dm: any) => ({ 
          projectId, id: dm.id, name: dm.name, 
          weight: dm.weight ?? 1.0 
        }))
      }),
      ...(state.competitors && state.competitors.length > 0 ? [prisma.competitor.createMany({
        data: state.competitors.map((c: any, idx: number) => ({ 
          projectId, 
          id: c.id ?? `COMP${idx + 1}`, 
          name: c.name, 
          price: c.price 
        }))
      })] : []),
      ...(scoreData.length > 0 ? [prisma.score.createMany({ data: scoreData })] : []),
      ...(weightData.length > 0 ? [prisma.weight.createMany({ data: weightData })] : []),
      ...(overrideData.length > 0 ? [prisma.scoreOverride.createMany({ data: overrideData })] : [])
    ]);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        alternatives: true,
        criteria: true,
        decisionMakers: true,
        competitors: true,
        scores: true,
        weights: true,
        scoreOverrides: true
      }
    });

    const result = calculateProjectResult(project!);
    res.json({ project, result });

  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
