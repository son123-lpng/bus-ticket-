import News from '../models/news.m.js';

const NewsController = {
  async list(req, res) {
    const news = await News.getPublished(20);
    res.render('news/list', {
      title: 'Tin tức',
      news,
      user: req.session.user
    });
  },

  async detail(req, res) {
    const item = await News.findById(req.params.id);
    if (!item) {
      return res.status(404).render('notFound', { title: 'Không tìm thấy' });
    }
    res.render('news/detail', {
      title: item.title,
      item,
      user: req.session.user
    });
  }
};

export default NewsController;
