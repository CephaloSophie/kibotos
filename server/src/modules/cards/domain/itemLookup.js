/** Jointure « ce que ce collectionneur possède de cette carte ». */
export const itemLookup = (userId, project) => ({
  $lookup: {
    from: 'items',
    localField: '_id',
    foreignField: 'cardId',
    as: 'item',
    pipeline: [{ $match: { userId } }, { $project: project }],
  },
});
